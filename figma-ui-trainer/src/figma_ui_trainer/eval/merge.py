"""Merge mostly-overlapping detections in the tool output (post-NMS, device px, UIElement dicts).

Per-class NMS (IoU 0.5) leaves duplicates that an LLM then has to read twice:
  * same class, one box (nearly) inside another  -> intersection / smaller area >= `contain` (default 0.8)
  * different class, near-identical boxes        -> IoU >= `cross_iou` (default 0.7)
Legit nesting (icon in button, text in card) has different classes and low IoU, so it is kept.
Greedy by confidence: each detection joins the first kept cluster it matches, else starts a new one.
Cluster result = highest-confidence class/confidence, union bbox, tap point = union centre.
Must stay equivalent to ui-vision-inference/src/postprocess/mergeOverlaps.ts.
"""

from __future__ import annotations

import math


def _ratios(a: dict, b: dict) -> tuple[float, float]:
    """(IoU, intersection / smaller-area) for two {'x','y','width','height'} boxes (top-left origin)."""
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
    kept: list[dict] = []
    for d in sorted(dets, key=lambda e: -e["confidence"]):
        for k in kept:
            iou, ioma = _ratios(k["bbox"], d["bbox"])
            if (k["class"] == d["class"] and ioma >= contain) or iou >= cross_iou:
                x1, y1 = min(k["bbox"]["x"], d["bbox"]["x"]), min(k["bbox"]["y"], d["bbox"]["y"])
                x2 = max(k["bbox"]["x"] + k["bbox"]["width"], d["bbox"]["x"] + d["bbox"]["width"])
                y2 = max(k["bbox"]["y"] + k["bbox"]["height"], d["bbox"]["y"] + d["bbox"]["height"])
                k["bbox"] = {"x": x1, "y": y1, "width": x2 - x1, "height": y2 - y1}
                k["x"], k["y"] = math.floor((x1 + x2) / 2 + 0.5), math.floor((y1 + y2) / 2 + 0.5)  # == JS Math.round
                break
        else:
            kept.append({**d, "bbox": dict(d["bbox"])})
    return kept
