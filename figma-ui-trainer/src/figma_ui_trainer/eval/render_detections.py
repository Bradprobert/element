"""Render detector output on screenshots: raw (post-NMS) vs overlap-merged, side by side.

    python -m figma_ui_trainer.eval.render_detections --onnx artifacts/benchmarks/models/10k_384x640.onnx \
        --frames /tmp/emu/home.png --samples 4
Writes artifacts/benchmarks/viz/<name>.png (left: raw, right: merged; label = class + confidence).
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np

from ..config import get_settings
from ..labels import load_labels
from .latency_bench import PROVIDERS, letterbox_np, postprocess
from .merge import merge_overlaps
from .token_bench import elements, pick_images

PALETTE = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#84cc16",
           "#06b6d4", "#a855f7", "#eab308", "#22d3ee"]


def draw(im, dets: list[dict], names, title: str):
    from PIL import ImageDraw

    out = im.copy()
    d = ImageDraw.Draw(out)
    lw = max(2, im.width // 360)
    for e in dets:
        c = PALETTE[names.index(e["class"]) % len(PALETTE)]
        b = e["bbox"]
        d.rectangle([b["x"], b["y"], b["x"] + b["width"], b["y"] + b["height"]], outline=c, width=lw)
        d.text((b["x"] + 3, b["y"] + 2), f"{e['class']} {e['confidence']:.2f}", fill=c)
    d.rectangle([0, 0, im.width, 18], fill="black")
    d.text((6, 3), f"{title}: {len(dets)} elements", fill="white")
    return out


def main() -> None:
    import onnxruntime as ort
    from PIL import Image

    ap = argparse.ArgumentParser()
    ap.add_argument("--onnx", type=Path, required=True)
    ap.add_argument("--samples", type=int, default=4)
    ap.add_argument("--frames", nargs="*", type=Path, default=[])
    ap.add_argument("--conf", type=float, default=0.25)
    a = ap.parse_args()
    names = list(load_labels())
    sess = ort.InferenceSession(str(a.onnx), providers=[PROVIDERS["cpu"]])
    inp = sess.get_inputs()[0]
    H, W = inp.shape[2], inp.shape[3]
    out_dir = get_settings().artifacts_dir / "benchmarks" / "viz"
    out_dir.mkdir(parents=True, exist_ok=True)
    for p in pick_images(a.samples, a.frames):
        im = Image.open(p).convert("RGB")
        canvas, s, px, py = letterbox_np(im, W, H)
        x = np.asarray(canvas, dtype=np.float32).transpose(2, 0, 1)[None] / 255.0
        boxes, sc, cl = postprocess(sess.run(None, {inp.name: x})[0], conf=a.conf)
        raw = elements(boxes, sc, cl, names, s, px, py, im.width, im.height)
        left, right = draw(im, raw, names, "raw"), draw(im, merge_overlaps(raw), names, "merged")
        sheet = Image.new("RGB", (im.width * 2 + 8, im.height), "white")
        sheet.paste(left, (0, 0)); sheet.paste(right, (im.width + 8, 0))
        sheet.thumbnail((1400, 1400))
        sheet.save(out_dir / f"{p.stem[:40]}.png")
        print(out_dir / f"{p.stem[:40]}.png", len(raw), "->", len(merge_overlaps(raw)))


if __name__ == "__main__":
    main()
