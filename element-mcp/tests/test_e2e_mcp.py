"""End-to-end tests for VisionEngine and the element-mcp server tools."""

from __future__ import annotations

import hashlib
import json
from types import SimpleNamespace

import numpy as np
from PIL import Image

from element_mcp import server
from element_mcp.engine import session as session_mod
from element_mcp.engine.preprocess import letterbox_image
from element_mcp.engine.session import VisionEngine

LABELS = [
    "button",
    "text_input",
    "checkbox",
    "radio",
    "toggle",
    "icon",
    "text_label",
    "image",
    "tab",
    "list_item",
    "card",
    "dropdown",
    "spinner",
]


def _build_realistic_yolo_tensor(
    orig_w: int,
    orig_h: int,
    detections: list[tuple[int, int, float, float, float, float, float]],
) -> np.ndarray:
    """Build a [1, 17, 5040] YOLOv8 tensor from original-pixel (cx, cy, w, h) boxes."""
    im = Image.new("RGB", (orig_w, orig_h), (18, 24, 38))
    _, lb = letterbox_image(im, 384, 640)
    tensor = np.zeros((1, 17, 5040), dtype=np.float32)
    for anchor_idx, cls_id, conf, cx_px, cy_px, w_px, h_px in detections:
        tensor[0, 0, anchor_idx] = cx_px * lb.scale + lb.pad_left
        tensor[0, 1, anchor_idx] = cy_px * lb.scale + lb.pad_top
        tensor[0, 2, anchor_idx] = w_px * lb.scale
        tensor[0, 3, anchor_idx] = h_px * lb.scale
        tensor[0, 4 + cls_id, anchor_idx] = conf
    return tensor


def _setup_model_dir(tmp_path) -> tuple:
    model_dir = tmp_path / "artifacts" / "v0.1.0"
    model_dir.mkdir(parents=True)

    onnx_bytes = b"placeholder-yolov8n-fast-path-onnx"
    onnx_path = model_dir / "fast_path.onnx"
    onnx_path.write_bytes(onnx_bytes)

    manifest = {
        "modelVersion": "0.1.0",
        "inputShape": [384, 640],
        "letterbox": {
            "padTop": 0,
            "padBottom": 0,
            "padLeft": 44,
            "padRight": 44,
            "scale": 640 / 2532,
        },
        "labelMap": {str(i): name for i, name in enumerate(LABELS)},
        "quantization": "fp32",
        "executionProvidersTested": ["cpu"],
        "latencyMs": {
            "fastPath": {"p50": 14.1, "p95": 18.4, "p99": 21.0},
        },
        "sha256": hashlib.sha256(onnx_bytes).hexdigest(),
        "license": "Apache-2.0",
        "trainingSources": ["oss_dom", "figma_plugin"],
    }
    (model_dir / "manifest.json").write_text(json.dumps(manifest, indent=2))

    img_path = tmp_path / "screen.png"
    im = Image.new("RGB", (1170, 2532), (12, 18, 32))
    im.save(img_path, format="PNG")
    return model_dir, img_path


def test_e2e_vision_engine_and_mcp_server_tools(tmp_path, monkeypatch):
    model_dir, img_path = _setup_model_dir(tmp_path)

    # Multiple boxes across classes + an overlapping contained same-class button
    yolo_tensor = _build_realistic_yolo_tensor(
        1170,
        2532,
        [
            (42, 5, 0.89, 270.0, 180.0, 60.0, 60.0),      # icon
            (300, 1, 0.86, 585.0, 600.0, 900.0, 120.0),   # text_input
            (1200, 0, 0.94, 585.0, 1800.0, 840.0, 180.0), # outer button
            (1201, 0, 0.72, 420.0, 1800.0, 300.0, 120.0), # contained same-class button (IoU<0.5, ioma=1.0)
            (2500, 4, 0.91, 900.0, 1100.0, 120.0, 66.0),  # toggle
        ],
    )
    assert yolo_tensor.shape == (1, 17, 5040)

    class FakeInferenceSession:
        def __init__(self, model_path, sess_options=None, providers=None):
            self.model_path = model_path
            self._providers = ["CPUExecutionProvider"]

        def get_providers(self):
            return list(self._providers)

        def get_inputs(self):
            return [SimpleNamespace(name="images")]

        def run(self, output_names, input_feed):
            tensor = input_feed["images"]
            assert tensor.shape == (1, 3, 640, 384)
            assert tensor.dtype == np.float32
            return [yolo_tensor]

    monkeypatch.setattr(session_mod.ort, "InferenceSession", FakeInferenceSession)
    monkeypatch.setattr(session_mod.ort, "get_available_providers", lambda: ["CPUExecutionProvider"])
    monkeypatch.setattr(server, "_ENGINE", None)
    monkeypatch.setattr(server, "_MODEL_DIR_OVERRIDE", model_dir)

    # 1. Direct VisionEngine.detect() verifies overlap merging behavior
    engine = VisionEngine(model_dir)
    unmerged_dets, timing = engine.detect(image_path=str(img_path), merge=False)
    assert len(unmerged_dets) == 5
    assert timing["image_size"] == [1170, 2532]

    merged_dets, _ = engine.detect(image_path=str(img_path), merge=True)
    assert len(merged_dets) == 4
    button_det = next(d for d in merged_dets if d["class"] == "button")
    assert button_det["confidence"] == 0.94
    assert abs(button_det["x"] - 585) <= 2
    assert abs(button_det["y"] - 1800) <= 2

    # 2. server.get_model_info()
    model_info = json.loads(server.get_model_info())
    assert model_info["status"] == "ready"
    assert model_info["onnx_file"] == "fast_path.onnx"
    assert model_info["active_providers"] == ["CPUExecutionProvider"]
    assert model_info["manifest"]["modelVersion"] == "0.1.0"
    assert len(model_info["manifest"]["labelMap"]) == 13

    # 3. server.find_interactable_elements() -> Android px JSON
    android_res = json.loads(
        server.find_interactable_elements(
            image_path=str(img_path),
            platform="android",
            output_format="json",
        )
    )
    assert android_res["platform"] == "android"
    assert len(android_res["elements"]) == 4
    android_btn = next(e for e in android_res["elements"] if e["class"] == "button")
    assert abs(android_btn["x"] - 585) <= 2
    assert abs(android_btn["y"] - 1800) <= 2
    assert abs(android_btn["bbox"]["width"] - 840) <= 4
    assert abs(android_btn["bbox"]["height"] - 180) <= 4

    # 4. server.find_interactable_elements() -> iOS @3x pt JSON
    ios_res = json.loads(
        server.find_interactable_elements(
            image_path=str(img_path),
            platform="ios",
            device_width=1170,
            device_height=2532,
            scale_factor=3.0,
            output_format="json",
        )
    )
    assert ios_res["platform"] == "ios"
    assert len(ios_res["elements"]) == 4
    ios_btn = next(e for e in ios_res["elements"] if e["class"] == "button")
    assert abs(ios_btn["x"] - 195) <= 2
    assert abs(ios_btn["y"] - 600) <= 2
    assert abs(ios_btn["bbox"]["width"] - 280) <= 2
    assert abs(ios_btn["bbox"]["height"] - 60) <= 2

    # 5. server.find_interactable_elements() -> compact and tap_only formats
    compact_out = server.find_interactable_elements(
        image_path=str(img_path),
        platform="android",
        output_format="compact",
    )
    compact_lines = compact_out.splitlines()
    assert compact_lines[0].startswith("# 4 elements (android, ")
    assert "CPUExecutionProvider)" in compact_lines[0]
    assert len(compact_lines) == 5
    assert compact_lines[1].startswith("[0] icon @(")
    assert compact_lines[2].startswith("[1] text_input @(")
    assert compact_lines[3].startswith("[2] toggle @(")
    assert compact_lines[4].startswith("[3] button @(")
    assert "0.94" in compact_lines[4]

    tap_only_out = server.find_interactable_elements(
        image_path=str(img_path),
        platform="android",
        output_format="tap_only",
    )
    tap_lines = tap_only_out.splitlines()
    assert len(tap_lines) == 4
    assert tap_lines[0].startswith("[0] icon @(")
    assert "0.89" not in tap_lines[0]
    assert "x" not in tap_lines[0].split("@")[1]

    # 6. server.render_wireframe_svg()
    svg = server.render_wireframe_svg(image_path=str(img_path))
    assert svg.startswith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1170 2532"')
    assert svg.endswith("</svg>")
    for expected in ("[0] icon 0.89", "[1] text_input 0.86", "[2] toggle 0.91", "[3] button 0.94"):
        assert expected in svg
