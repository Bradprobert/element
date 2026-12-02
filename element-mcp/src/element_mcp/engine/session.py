"""Warm singleton ONNX Runtime InferenceSession manager with EP auto-detection."""

from __future__ import annotations

import json
import os
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort

from ..types import ModelManifest
from .postprocess import decode_and_nms, merge_overlaps, rescale_to_device
from .preprocess import decode_image, prepare_input_tensor

EP_PRIORITY = [
    "CoreMLExecutionProvider",
    "CUDAExecutionProvider",
    "DmlExecutionProvider",
    "CPUExecutionProvider",
]


def detect_execution_providers() -> list[str]:
    avail = set(ort.get_available_providers())
    chosen = [ep for ep in EP_PRIORITY if ep in avail]
    return chosen or ["CPUExecutionProvider"]


class VisionEngine:
    """Holds a warm ONNX Runtime session and manifest contract for sub-20ms inference."""

    def __init__(self, model_dir: Path, intra_op_threads: int | None = None):
        self.model_dir = Path(model_dir)
        manifest_path = self.model_dir / "manifest.json"
        self.manifest = ModelManifest.model_validate_json(manifest_path.read_text())

        onnx_path = self.model_dir / "fast_path_int8.onnx"
        if not onnx_path.exists():
            onnx_path = self.model_dir / "fast_path.onnx"
        if not onnx_path.exists():
            raise FileNotFoundError(f"Missing ONNX model in {self.model_dir}")
        self.onnx_path = onnx_path

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = intra_op_threads or min(4, os.cpu_count() or 2)
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL

        providers = detect_execution_providers()
        self.session = ort.InferenceSession(str(self.onnx_path), sess_options=opts, providers=providers)
        self.active_providers = self.session.get_providers()
        self.input_name = self.session.get_inputs()[0].name
        self.target_w, self.target_h = self.manifest.inputShape

        # Warm up session once so first MCP call has no cold-start penalty
        dummy = np.zeros((1, 3, self.target_h, self.target_w), dtype=np.float32)
        self.session.run(None, {self.input_name: dummy})

    def detect(
        self,
        image_path: str | None = None,
        image_base64: str | None = None,
        device_width: int | None = None,
        device_height: int | None = None,
        scale_factor: float = 1.0,
        min_confidence: float = 0.25,
        iou_threshold: float = 0.5,
        merge: bool = True,
    ) -> tuple[list[dict], dict]:
        t0 = time.perf_counter()
        im = decode_image(image_path=image_path, image_base64=image_base64)
        tensor, lb = prepare_input_tensor(im, self.target_w, self.target_h)
        t1 = time.perf_counter()
        raw = self.session.run(None, {self.input_name: tensor})[0]
        t2 = time.perf_counter()
        boxes, scores, cls_ids = decode_and_nms(raw, conf=min_confidence, iou=iou_threshold)
        dets = rescale_to_device(
            boxes,
            scores,
            cls_ids,
            self.manifest.labelMap,
            lb,
            device_width=device_width,
            device_height=device_height,
            scale_factor=scale_factor,
        )
        if merge:
            dets = merge_overlaps(dets)
        t3 = time.perf_counter()
        timing = {
            "preprocess_ms": round((t1 - t0) * 1000, 2),
            "inference_ms": round((t2 - t1) * 1000, 2),
            "postprocess_ms": round((t3 - t2) * 1000, 2),
            "total_ms": round((t3 - t0) * 1000, 2),
            "image_size": [lb.orig_w, lb.orig_h],
        }
        return dets, timing
