"""Output-token benchmark: what the detector's output costs an LLM vs sending the screenshot itself.

    python -m figma_ui_trainer.eval.token_bench --onnx artifacts/benchmarks/models/10k_384x640.onnx
    python -m figma_ui_trainer.eval.token_bench --onnx ... --frames /tmp/emu/*.png --samples 200

For N screenshots (val split sample + optional extra frames) runs the detector (conf 0.25, NMS 0.5),
maps boxes back to the original image px (device-scaled), serialises with four formats and counts tokens:
  json_pretty  UIElement[] with indent=2 (what a naive MCP tool returns)
  json_min     same, minified separators
  compact      one line/element "[i] class @(x,y) WxH conf"  (== ui-vision-inference toCompactPromptList)
  tap_only     "[i] class @(x,y)"                              (selection/grounding prompts)
Baseline: image-input tokens a multimodal LLM would spend on the same screenshot, per Anthropic's published
estimate tokens ~= w*h/750 after downscaling to long edge <= 1568 px and <= ~1600 tokens (~1.15 MP);
`native` = w*h/750 with no downscale (upper bound).
Tokenizer: tiktoken cl100k_base as a *proxy* (Claude's tokenizer is not public); chars/4 shown alongside.
Caveat (also shown on the dashboard): the detector output has no text/OCR, so it is not like-for-like with
what a vision LLM can read from the pixels. Results: artifacts/benchmarks/tokens.json.
"""

from __future__ import annotations

import argparse
import json
import math
import time
from pathlib import Path

import numpy as np

from ..config import get_settings
from ..labels import load_labels
from .merge import merge_overlaps
from .latency_bench import PROVIDERS, letterbox_np, postprocess

FORMATS = ("json_pretty", "json_min", "compact", "tap_only")


def elements(boxes: np.ndarray, scores: np.ndarray, cls: np.ndarray, names, s: float, px: int, py: int,
             W: int, H: int) -> list[dict]:
    """Letterboxed xyxy -> original-image UIElement dicts (ints; tap = bbox centre)."""
    out = []
    for (x1, y1, x2, y2), sc, c in zip(boxes, scores, cls):
        x1, x2 = (x1 - px) / s, (x2 - px) / s
        y1, y2 = (y1 - py) / s, (y2 - py) / s
        x1, y1, x2, y2 = max(0.0, x1), max(0.0, y1), min(float(W), x2), min(float(H), y2)
        if x2 <= x1 or y2 <= y1:
            continue
        out.append({"class": names[int(c)],
                    "bbox": {"x": round(x1), "y": round(y1), "width": round(x2 - x1), "height": round(y2 - y1)},
                    "confidence": round(float(sc), 2), "x": round((x1 + x2) / 2), "y": round((y1 + y2) / 2)})
    return out


def compact_list(dets: list[dict]) -> list[str]:
    """Byte-identical to toCompactPromptList (ui-vision-inference/src/postprocess/compactSerializer.ts)."""
    ordered = sorted(dets, key=lambda d: (d["y"], d["x"]))
    return [f"[{i}] {d['class']} @({d['x']},{d['y']}) {d['bbox']['width']}x{d['bbox']['height']} "
            f"{d['confidence']:.2f}" for i, d in enumerate(ordered)]


def serialise(dets: list[dict]) -> dict[str, str]:
    ordered = sorted(dets, key=lambda d: (d["y"], d["x"]))
    return {
        "json_pretty": json.dumps(ordered, indent=2),
        "json_min": json.dumps(ordered, separators=(",", ":")),
        "compact": "\n".join(compact_list(dets)),
        "tap_only": "\n".join(f"[{i}] {d['class']} @({d['x']},{d['y']})" for i, d in enumerate(ordered)),
    }


def image_tokens(w: int, h: int) -> dict:
    """Anthropic's published image-token estimate (w*h/750), with and without the API's downscale."""
    native = math.ceil(w * h / 750)
    scale = min(1.0, 1568 / max(w, h), math.sqrt(1600 * 750 / (w * h)))
    rw, rh = max(1, round(w * scale)), max(1, round(h * scale))
    return {"native": native, "resized": math.ceil(rw * rh / 750), "resized_px": [rw, rh]}


def stats(a) -> dict:
    a = np.asarray(a, dtype=float)
    if not a.size:
        return {"p50": 0, "p95": 0, "max": 0, "mean": 0, "n": 0}
    return {"p50": float(np.percentile(a, 50)), "p95": float(np.percentile(a, 95)), "max": float(a.max()),
            "mean": float(a.mean()), "n": int(a.size)}


def pick_images(samples: int, frames: list[Path]) -> list[Path]:
    val = sorted((get_settings().data_processed_dir / "val" / "images").glob("*.jpg"))
    step = max(1, len(val) // max(1, samples))
    return val[::step][:samples] + [f for f in frames if f.exists()]


def run(onnx: Path, samples: int = 200, frames: list[Path] | None = None, provider: str = "cpu",
        conf: float = 0.25, label: str = "", merge: bool = True) -> dict:
    import onnxruntime as ort
    import tiktoken
    from PIL import Image

    enc = tiktoken.get_encoding("cl100k_base")
    names = load_labels()
    sess = ort.InferenceSession(str(onnx), providers=[PROVIDERS[provider], "CPUExecutionProvider"])
    inp = sess.get_inputs()[0]
    H, W = inp.shape[2], inp.shape[3]
    paths = pick_images(samples, frames or [])
    tok = {f: [] for f in FORMATS}
    chars = {f: [] for f in FORMATS}
    ndet, nraw, native, resized, rows = [], [], [], [], []
    for p in paths:
        im = Image.open(p).convert("RGB")
        canvas, s, px, py = letterbox_np(im, W, H)
        x = np.asarray(canvas, dtype=np.float32).transpose(2, 0, 1)[None] / 255.0
        boxes, sc, cl = postprocess(sess.run(None, {inp.name: x})[0], conf=conf)
        dets = elements(boxes, sc, cl, names, s, px, py, im.width, im.height)
        nraw.append(len(dets))
        if merge:
            dets = merge_overlaps(dets)
        txt = serialise(dets)
        for f in FORMATS:
            tok[f].append(len(enc.encode(txt[f])) if dets else 0)
            chars[f].append(len(txt[f]))
        it = image_tokens(im.width, im.height)
        ndet.append(len(dets)); native.append(it["native"]); resized.append(it["resized"])
        rows.append({"image": p.name, "size": [im.width, im.height], "n": len(dets),
                     **{f"tok_{f}": tok[f][-1] for f in FORMATS}, "image_tokens": it["resized"]})
    med = {f: float(np.median(tok[f])) for f in FORMATS}
    base = float(np.median(resized))
    result = {
        "generated_at": time.time(), "label": label, "model": onnx.name, "conf": conf, "images": len(paths),
        "tokenizer": "tiktoken cl100k_base (proxy for Claude's tokenizer)",
        "detections": stats(ndet),
        "merge": {"enabled": merge, "contain": 0.8, "cross_iou": 0.7, "detections_before": stats(nraw),
                  "removed_pct_mean": 100 * (1 - sum(ndet) / max(1, sum(nraw)))},
        "tokens": {f: stats(tok[f]) for f in FORMATS},
        "chars": {f: stats(chars[f]) for f in FORMATS},
        "chars_div4_p50": {f: float(np.median(chars[f])) / 4 for f in FORMATS},
        "baseline_image_tokens": {"resized": stats(resized), "native": stats(native),
                                  "formula": "ceil(w*h/750); resize to long edge<=1568 and <=1600 tokens"},
        "device_reference_image_tokens": {f"{w}x{h}": image_tokens(w, h) for w, h in
                                          [(720, 1280), (1080, 1920), (1080, 2400), (1440, 3120)]},
        "ratio_vs_image_p50": {f: (base / med[f] if med[f] else None) for f in FORMATS},
        "reduction_vs_image_pct_p50": {f: (100 * (1 - med[f] / base) if base else None) for f in FORMATS},
        "tokens_per_detection_compact": float(np.median([t / n for t, n in zip(tok["compact"], ndet) if n] or [0])),
        "caveat": "Detector output carries no text/OCR; a vision LLM can read text from pixels. "
                  "Pair with OCR (or accessibility tree) if copy matters.",
        "sample": rows[:40],
    }
    return result


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--onnx", type=Path, required=True)
    ap.add_argument("--samples", type=int, default=200)
    ap.add_argument("--frames", nargs="*", type=Path, default=[])
    ap.add_argument("--provider", default="cpu", choices=sorted(PROVIDERS))
    ap.add_argument("--conf", type=float, default=0.25)
    ap.add_argument("--no-merge", action="store_true", help="skip overlap merging (baseline)")
    ap.add_argument("--label", default="")
    a = ap.parse_args()
    res = run(a.onnx, a.samples, a.frames, a.provider, a.conf, a.label, not a.no_merge)
    out = get_settings().artifacts_dir / "benchmarks"
    out.mkdir(parents=True, exist_ok=True)
    (out / "tokens.json").write_text(json.dumps(res, indent=2))
    t, b = res["tokens"], res["baseline_image_tokens"]["resized"]["p50"]
    print(f"{res['images']} images, {res['detections']['p50']:.0f} det/frame p50 (max {res['detections']['max']:.0f}); "
          f"merge removed {res['merge']['removed_pct_mean']:.1f}% of detections")
    for f in FORMATS:
        print(f"  {f:12s} p50 {t[f]['p50']:7.0f}  p95 {t[f]['p95']:7.0f}  max {t[f]['max']:7.0f}  "
              f"-> {res['reduction_vs_image_pct_p50'][f]:.0f}% below image ({b:.0f})")


if __name__ == "__main__":
    main()
