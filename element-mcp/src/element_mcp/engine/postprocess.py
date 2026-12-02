"""Detection decoding, class-aware NMS, overlap merging, device rescaling, and serialization."""

from __future__ import annotations

import html
import math

import numpy as np

from .preprocess import LetterboxInfo

PALETTE = [
    "#38bdf8",
    "#6ea8fe",
    "#a78bfa",
    "#34d399",
    "#fbbf24",
    "#f472b6",
    "#f87171",
    "#2dd4bf",
    "#fb923c",
    "#a3e635",
    "#c084fc",
    "#22d3ee",
    "#e879f9",
]


def nms_xyxy(boxes: np.ndarray, scores: np.ndarray, iou: float = 0.5, max_det: int = 300) -> list[int]:
    order = np.argsort(-scores)
    keep: list[int] = []
    areas = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    while order.size and len(keep) < max_det:
        i = int(order[0])
        keep.append(i)
        rest = order[1:]
        xx1 = np.maximum(boxes[i, 0], boxes[rest, 0])
        yy1 = np.maximum(boxes[i, 1], boxes[rest, 1])
        xx2 = np.minimum(boxes[i, 2], boxes[rest, 2])
        yy2 = np.minimum(boxes[i, 3], boxes[rest, 3])
        inter = np.clip(xx2 - xx1, 0, None) * np.clip(yy2 - yy1, 0, None)
        order = rest[inter / (areas[i] + areas[rest] - inter + 1e-9) < iou]
    return keep


def decode_and_nms(
    raw_output: np.ndarray,
    conf: float = 0.25,
    iou: float = 0.5,
    max_det: int = 300,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Decode Ultralytics YOLOv8 [1, 4+nc, N] output into (xyxy, scores, class_ids)."""
    preds = raw_output[0].T
    scores = preds[:, 4:].max(axis=1)
    mask = scores > conf
    preds, scores = preds[mask], scores[mask]
    if not len(preds):
        return np.zeros((0, 4), dtype=np.float32), scores, np.zeros(0, dtype=np.int64)
    cls = preds[:, 4:].argmax(axis=1)
    xyxy = np.stack(
        [
            preds[:, 0] - preds[:, 2] / 2,
            preds[:, 1] - preds[:, 3] / 2,
            preds[:, 0] + preds[:, 2] / 2,
            preds[:, 1] + preds[:, 3] / 2,
        ],
        axis=1,
    )
    keep = nms_xyxy(xyxy + cls[:, None] * 4096.0, scores, iou=iou, max_det=max_det)
    return xyxy[keep], scores[keep], cls[keep]


def rescale_to_device(
    boxes_xyxy: np.ndarray,
    scores: np.ndarray,
    cls_ids: np.ndarray,
    label_map: dict[str, str],
    lb: LetterboxInfo,
    device_width: int | None = None,
    device_height: int | None = None,
    scale_factor: float = 1.0,
) -> list[dict]:
    """Un-letterbox model boxes, scale to target device coordinates (px or iOS pt), compute tap center."""
    dw = float(device_width or lb.orig_w) / max(scale_factor, 1e-6)
    dh = float(device_height or lb.orig_h) / max(scale_factor, 1e-6)
    sx = dw / lb.orig_w
    sy = dh / lb.orig_h

    out: list[dict] = []
    for (x1, y1, x2, y2), sc, c in zip(boxes_xyxy, scores, cls_ids):
        # Un-letterbox back to original image pixels
        ix1 = (float(x1) - lb.pad_left) / lb.scale
        ix2 = (float(x2) - lb.pad_left) / lb.scale
        iy1 = (float(y1) - lb.pad_top) / lb.scale
        iy2 = (float(y2) - lb.pad_top) / lb.scale

        # Drop detections whose center falls inside letterbox padding
        cx_img, cy_img = (ix1 + ix2) / 2.0, (iy1 + iy2) / 2.0
        if not (0.0 <= cx_img <= lb.orig_w and 0.0 <= cy_img <= lb.orig_h):
            continue

        dx1 = max(0.0, ix1 * sx)
        dy1 = max(0.0, iy1 * sy)
        dx2 = min(dw, ix2 * sx)
        dy2 = min(dh, iy2 * sy)
        if dx2 <= dx1 or dy2 <= dy1:
            continue

        rx, ry = round(dx1), round(dy1)
        rw, rh = max(1, round(dx2 - dx1)), max(1, round(dy2 - dy1))
        out.append(
            {
                "class": label_map.get(str(int(c)), f"class_{int(c)}"),
                "bbox": {"x": rx, "y": ry, "width": rw, "height": rh},
                "confidence": round(float(sc), 2),
                "x": math.floor((dx1 + dx2) / 2.0 + 0.5),
                "y": math.floor((dy1 + dy2) / 2.0 + 0.5),
            }
        )
    return out


def _ratios(a: dict, b: dict) -> tuple[float, float]:
    ax2, ay2 = a["x"] + a["width"], a["y"] + a["height"]
    bx2, by2 = b["x"] + b["width"], b["y"] + b["height"]
    iw = min(ax2, bx2) - max(a["x"], b["x"])
    ih = min(ay2, by2) - max(a["y"], b["y"])
    if iw <= 0 or ih <= 0:
        return 0.0, 0.0
    inter = iw * ih
    aa, ba = a["width"] * a["height"], b["width"] * b["height"]
    return inter / (aa + ba - inter), inter / max(1, min(aa, ba))


def merge_overlaps(dets: list[dict], contain: float = 0.8, cross_iou: float = 0.7) -> list[dict]:
    """Merge contained same-class boxes and near-duplicate cross-class boxes."""
    kept: list[dict] = []
    for d in sorted(dets, key=lambda e: -e["confidence"]):
        for k in kept:
            iou, ioma = _ratios(k["bbox"], d["bbox"])
            if (k["class"] == d["class"] and ioma >= contain) or iou >= cross_iou:
                x1 = min(k["bbox"]["x"], d["bbox"]["x"])
                y1 = min(k["bbox"]["y"], d["bbox"]["y"])
                x2 = max(k["bbox"]["x"] + k["bbox"]["width"], d["bbox"]["x"] + d["bbox"]["width"])
                y2 = max(k["bbox"]["y"] + k["bbox"]["height"], d["bbox"]["y"] + d["bbox"]["height"])
                k["bbox"] = {"x": x1, "y": y1, "width": x2 - x1, "height": y2 - y1}
                k["x"] = math.floor((x1 + x2) / 2 + 0.5)
                k["y"] = math.floor((y1 + y2) / 2 + 0.5)
                break
        else:
            kept.append({**d, "bbox": dict(d["bbox"])})
    return kept


def to_compact_prompt_list(dets: list[dict]) -> list[str]:
    ordered = sorted(dets, key=lambda d: (d["y"], d["x"]))
    return [
        f"[{i}] {d['class']} @({d['x']},{d['y']}) {d['bbox']['width']}x{d['bbox']['height']} {d['confidence']:.2f}"
        for i, d in enumerate(ordered)
    ]


def to_tap_only_list(dets: list[dict]) -> list[str]:
    ordered = sorted(dets, key=lambda d: (d["y"], d["x"]))
    return [f"[{i}] {d['class']} @({d['x']},{d['y']})" for i, d in enumerate(ordered)]


def render_wireframe_svg(dets: list[dict], width: int, height: int) -> str:
    """Render a lightweight SVG wireframe visualization of detections + tap crosshairs."""
    ordered = sorted(dets, key=lambda d: (d["y"], d["x"]))
    layers = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" style="background:#070b18">'
    ]
    for i, d in enumerate(ordered):
        b = d["bbox"]
        col = PALETTE[hash(d["class"]) % len(PALETTE)]
        lbl = html.escape(f"[{i}] {d['class']} {d['confidence']:.2f}")
        layers.append(
            f'<rect x="{b["x"]}" y="{b["y"]}" width="{b["width"]}" height="{b["height"]}" '
            f'rx="6" fill="{col}" fill-opacity="0.10" stroke="{col}" stroke-width="2"/>'
        )
        layers.append(f'<circle cx="{d["x"]}" cy="{d["y"]}" r="4" fill="{col}"/>')
        layers.append(
            f'<text x="{b["x"] + 4}" y="{max(14, b["y"] - 4)}" fill="{col}" '
            f'font-family="monospace" font-size="12">{lbl}</text>'
        )
    layers.append("</svg>")
    return "\n".join(layers)
