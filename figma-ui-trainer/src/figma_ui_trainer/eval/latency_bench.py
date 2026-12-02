"""Latency benchmark for exported detectors (feeds manifest `latencyMs` and the dashboard).

    python -m figma_ui_trainer.eval.latency_bench --weights artifacts/runs/curve/10k/weights/best.pt
    python -m figma_ui_trainer.eval.latency_bench --onnx a.onnx b.onnx --providers cpu coreml

Measures, per (model shape x execution provider), on one device-sized screenshot:
  * model-only inference (p50/p95/p99/min over N runs after warm-up)
  * full pipeline stages: PNG decode, resize+letterbox, tensorize, inference, postprocess (decode+NMS)
Results: artifacts/benchmarks/latency.json (+ timestamped copy). Notes: Python/PIL/numpy pre/post
proxies — the TypeScript package (sharp + onnxruntime-node) will differ; model-only numbers carry over.
"""

from __future__ import annotations

import argparse
import io
import json
import os
import platform
import subprocess
import time
from pathlib import Path

import numpy as np

from ..config import get_settings

PROVIDERS = {"cpu": "CPUExecutionProvider", "coreml": "CoreMLExecutionProvider", "cuda": "CUDAExecutionProvider"}


def pctiles(ms: list[float]) -> dict:
    a = np.asarray(ms, dtype=float)
    return {"p50": float(np.percentile(a, 50)), "p95": float(np.percentile(a, 95)),
            "p99": float(np.percentile(a, 99)), "min": float(a.min()), "mean": float(a.mean()), "n": int(a.size)}


def nms_xyxy(boxes: np.ndarray, scores: np.ndarray, iou: float = 0.5, max_det: int = 300) -> list[int]:
    order = np.argsort(-scores)
    keep: list[int] = []
    areas = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    while order.size and len(keep) < max_det:
        i = int(order[0])
        keep.append(i)
        rest = order[1:]
        xx1 = np.maximum(boxes[i, 0], boxes[rest, 0]); yy1 = np.maximum(boxes[i, 1], boxes[rest, 1])
        xx2 = np.minimum(boxes[i, 2], boxes[rest, 2]); yy2 = np.minimum(boxes[i, 3], boxes[rest, 3])
        inter = np.clip(xx2 - xx1, 0, None) * np.clip(yy2 - yy1, 0, None)
        order = rest[inter / (areas[i] + areas[rest] - inter + 1e-9) < iou]
    return keep


def postprocess(out: np.ndarray, conf: float = 0.25, iou: float = 0.5, max_det: int = 300):
    """Ultralytics raw output [1, 4+nc, N] (xywh in input px) -> (xyxy, score, cls) after class-aware NMS."""
    p = out[0].T
    scores = p[:, 4:].max(1)
    m = scores > conf
    p, scores = p[m], scores[m]
    if not len(p):
        return np.zeros((0, 4)), scores, np.zeros(0, dtype=int)
    cls = p[:, 4:].argmax(1)
    xyxy = np.stack([p[:, 0] - p[:, 2] / 2, p[:, 1] - p[:, 3] / 2, p[:, 0] + p[:, 2] / 2, p[:, 1] + p[:, 3] / 2], 1)
    keep = nms_xyxy(xyxy + cls[:, None] * 4096.0, scores, iou, max_det)  # class offset => per-class NMS
    return xyxy[keep], scores[keep], cls[keep]


def letterbox_np(im, W: int, H: int):
    from PIL import Image

    s = min(W / im.width, H / im.height)
    nw, nh = round(im.width * s), round(im.height * s)
    px, py = (W - nw) // 2, (H - nh) // 2
    canvas = Image.new("RGB", (W, H), (114, 114, 114))
    canvas.paste(im.resize((nw, nh), Image.BILINEAR), (px, py))
    return canvas, s, px, py


def default_image() -> bytes:
    """A device-sized (1080x2400) PNG built from the first processed val image."""
    from PIL import Image

    s = get_settings()
    p = sorted((s.data_processed_dir / "val" / "images").glob("*.jpg"))[0]
    b = io.BytesIO()
    Image.open(p).convert("RGB").resize((1080, 2400)).save(b, "PNG")
    return b.getvalue()


def bench_model(onnx: Path, provider: str, png: bytes, runs: int = 100, warm: int = 15) -> dict:
    import onnxruntime as ort
    from PIL import Image

    sess = ort.InferenceSession(str(onnx), providers=[PROVIDERS[provider], "CPUExecutionProvider"])
    inp = sess.get_inputs()[0]
    H, W = inp.shape[2], inp.shape[3]
    dummy = np.random.rand(*inp.shape).astype(np.float32)
    for _ in range(warm):
        sess.run(None, {inp.name: dummy})
    infer = []
    for _ in range(runs):
        t = time.perf_counter(); sess.run(None, {inp.name: dummy}); infer.append((time.perf_counter() - t) * 1000)
    dec, pre, ten, run, post, tot, ndet = [], [], [], [], [], [], []
    for i in range(max(30, runs // 3) + 5):
        t0 = time.perf_counter()
        im = Image.open(io.BytesIO(png)).convert("RGB"); t1 = time.perf_counter()
        canvas, s, px, py = letterbox_np(im, W, H); t2 = time.perf_counter()
        x = np.asarray(canvas, dtype=np.float32).transpose(2, 0, 1)[None] / 255.0; t3 = time.perf_counter()
        out = sess.run(None, {inp.name: x})[0]; t4 = time.perf_counter()
        boxes, sc, cl = postprocess(out); t5 = time.perf_counter()
        if i >= 5:
            dec.append((t1 - t0) * 1e3); pre.append((t2 - t1) * 1e3); ten.append((t3 - t2) * 1e3)
            run.append((t4 - t3) * 1e3); post.append((t5 - t4) * 1e3); tot.append((t5 - t0) * 1e3); ndet.append(len(boxes))
    med = lambda a: float(np.median(a))  # noqa: E731
    return {
        "model": onnx.name, "provider": provider, "input": [W, H], "model_only_ms": pctiles(infer),
        "pipeline_ms": {"png_decode": med(dec), "resize_letterbox": med(pre), "tensorize": med(ten),
                        "inference": med(run), "postprocess": med(post), "total_p50": med(tot),
                        "total_p95": float(np.percentile(tot, 95))},
        "detections_median": med(ndet), "fps_sequential": 1000.0 / med(tot),
    }


def hardware() -> dict:
    cpu = platform.processor() or platform.machine()
    try:
        cpu = subprocess.run(["sysctl", "-n", "machdep.cpu.brand_string"], capture_output=True, text=True, timeout=3).stdout.strip() or cpu
    except Exception:  # noqa: BLE001
        pass
    import onnxruntime as ort

    return {"cpu": cpu, "cores": os.cpu_count(), "os": platform.platform(), "onnxruntime": ort.__version__,
            "providers_available": ort.get_available_providers(), "loadavg_1m": os.getloadavg()[0]}


def export_shapes(weights: Path, out_dir: Path) -> list[Path]:
    from ultralytics import YOLO

    out_dir.mkdir(parents=True, exist_ok=True)
    paths = []
    for name, sz in (("640x640", (640, 640)), ("384x640", (640, 384))):  # (h, w)
        p = Path(YOLO(str(weights)).export(format="onnx", imgsz=sz, opset=17, dynamic=False, simplify=False))
        dst = out_dir / f"{weights.parent.parent.name}_{name}.onnx"
        p.replace(dst)
        paths.append(dst)
    return paths


def bench(onnx_paths: list[Path], providers: list[str], runs: int = 100, image: Path | None = None,
          label: str = "") -> dict:
    s = get_settings()
    png = Path(image).read_bytes() if image else default_image()
    import onnxruntime as ort

    avail = set(ort.get_available_providers())
    results = []
    for p in onnx_paths:
        for prov in providers:
            if PROVIDERS[prov] not in avail:
                continue
            results.append(bench_model(p, prov, png, runs))
    doc = {"created": time.time(), "label": label, "hardware": hardware(), "runs": runs,
           "screenshot": "1080x2400 PNG", "results": results,
           "caveat": "Python/PIL/numpy proxy; FP32; measured on a possibly loaded host (see loadavg_1m)."}
    out = s.artifacts_dir / "benchmarks"
    out.mkdir(parents=True, exist_ok=True)
    (out / "latency.json").write_text(json.dumps(doc, indent=1))
    (out / f"latency_{int(doc['created'])}.json").write_text(json.dumps(doc, indent=1))
    return doc


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", type=Path, help=".pt checkpoint; exported to 640x640 and 384x640 ONNX")
    ap.add_argument("--onnx", nargs="+", type=Path)
    ap.add_argument("--providers", nargs="+", default=["cpu", "coreml"], choices=sorted(PROVIDERS))
    ap.add_argument("--runs", type=int, default=100)
    ap.add_argument("--image", type=Path)
    ap.add_argument("--label", default="")
    a = ap.parse_args()
    paths = list(a.onnx or [])
    if a.weights:
        paths += export_shapes(a.weights, get_settings().artifacts_dir / "benchmarks" / "models")
    if not paths:
        ap.error("give --weights or --onnx")
    doc = bench(paths, a.providers, a.runs, a.image, a.label)
    for r in doc["results"]:
        p = r["pipeline_ms"]
        print(f"{r['model']:28s} {r['provider']:7s} model p50 {r['model_only_ms']['p50']:6.1f} ms | pipeline p50 {p['total_p50']:6.1f} ms "
              f"(decode {p['png_decode']:.1f} + pre {p['resize_letterbox']:.1f} + infer {p['inference']:.1f} + post {p['postprocess']:.1f}) ~{r['fps_sequential']:.0f} fps")


if __name__ == "__main__":
    main()
