"""Validation accuracy evaluation against data/processed/val (ONNX or PyTorch).

    python -m figma_ui_trainer.eval.accuracy --onnx artifacts/v0.1.0/fast_path.onnx
"""

from __future__ import annotations

import argparse
import json
import time
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image

from ..config import get_settings
from ..labels import load_labels
from .latency_bench import PROVIDERS, letterbox_np, postprocess


def _iou_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    if len(a) == 0 or len(b) == 0:
        return np.zeros((len(a), len(b)), dtype=float)
    xx1 = np.maximum(a[:, None, 0], b[None, :, 0])
    yy1 = np.maximum(a[:, None, 1], b[None, :, 1])
    xx2 = np.minimum(a[:, None, 2], b[None, :, 2])
    yy2 = np.minimum(a[:, None, 3], b[None, :, 3])
    inter = np.clip(xx2 - xx1, 0, None) * np.clip(yy2 - yy1, 0, None)
    aa = (a[:, 2] - a[:, 0]) * (a[:, 3] - a[:, 1])
    ba = (b[:, 2] - b[:, 0]) * (b[:, 3] - b[:, 1])
    return inter / np.maximum(aa[:, None] + ba[None, :] - inter, 1e-9)


def _ap(tp: np.ndarray, scores: np.ndarray, n_gt: int) -> tuple[float, float, float]:
    if n_gt == 0:
        return 0.0, 0.0, 0.0
    if len(tp) == 0:
        return 0.0, 0.0, 0.0
    order = np.argsort(-scores)
    tp_cum = np.cumsum(tp[order])
    fp_cum = np.cumsum(1.0 - tp[order])
    rec = tp_cum / n_gt
    prec = tp_cum / np.maximum(tp_cum + fp_cum, 1e-9)
    mrec = np.concatenate(([0.0], rec, [1.0]))
    mpre = np.concatenate(([1.0], prec, [0.0]))
    for i in range(len(mpre) - 2, -1, -1):
        mpre[i] = max(mpre[i], mpre[i + 1])
    idx = np.where(mrec[1:] != mrec[:-1])[0]
    ap = float(np.sum((mrec[idx + 1] - mrec[idx]) * mpre[idx + 1]))
    return ap, float(prec[-1]), float(rec[-1])


def evaluate_predictions(
    gt_by_image: dict[str, list[tuple[int, np.ndarray]]],
    pred_by_image: dict[str, list[tuple[int, float, np.ndarray]]],
    names: tuple[str, ...],
    iou_thresh: float = 0.5,
) -> dict:
    """Compute per-class AP50, precision, recall, and size-bucket recall."""
    per_cls_tp: dict[int, list[float]] = defaultdict(list)
    per_cls_scores: dict[int, list[float]] = defaultdict(list)
    gt_counts: dict[int, int] = defaultdict(int)
    size_hits = {"small_lt16": [0, 0], "medium_16_32": [0, 0], "large_ge32": [0, 0]}

    for img_id, gts in gt_by_image.items():
        preds = pred_by_image.get(img_id, [])
        for c, box in gts:
            gt_counts[c] += 1
        for c in range(len(names)):
            c_gt = [box for gc, box in gts if gc == c]
            c_pr = sorted([(sc, box) for pc, sc, box in preds if pc == c], key=lambda x: -x[0])
            matched = set()
            if c_gt and c_pr:
                ious = _iou_matrix(np.array([p[1] for p in c_pr]), np.array(c_gt))
                for pi, (sc, _) in enumerate(c_pr):
                    best_gi = int(np.argmax(ious[pi]))
                    if ious[pi, best_gi] >= iou_thresh and best_gi not in matched:
                        matched.add(best_gi)
                        per_cls_tp[c].append(1.0)
                    else:
                        per_cls_tp[c].append(0.0)
                    per_cls_scores[c].append(sc)
            else:
                for sc, _ in c_pr:
                    per_cls_tp[c].append(0.0)
                    per_cls_scores[c].append(sc)

            for gi, box in enumerate(c_gt):
                min_side = float(min(box[2] - box[0], box[3] - box[1]))
                bucket = "small_lt16" if min_side < 16 else "medium_16_32" if min_side < 32 else "large_ge32"
                size_hits[bucket][1] += 1
                if gi in matched:
                    size_hits[bucket][0] += 1

    per_class = {}
    aps = []
    for i, name in enumerate(names):
        n_gt = gt_counts[i]
        ap, p, r = _ap(np.array(per_cls_tp[i]), np.array(per_cls_scores[i]), n_gt)
        per_class[name] = {"ap50": round(ap, 4), "precision": round(p, 4), "recall": round(r, 4), "gt_count": n_gt}
        if n_gt > 0:
            aps.append(ap)

    return {
        "map50": round(float(np.mean(aps)) if aps else 0.0, 4),
        "per_class": per_class,
        "size_recall": {
            k: round(hit / tot, 4) if tot else None for k, (hit, tot) in size_hits.items()
        },
    }


def evaluate(onnx_path: Path, split: str = "val", conf: float = 0.01, iou: float = 0.5, limit: int | None = None) -> dict:
    """Run ONNX detector across processed split images and return full accuracy report."""
    import onnxruntime as ort

    s = get_settings()
    names = load_labels()
    img_dir = s.data_processed_dir / split / "images"
    lbl_dir = s.data_processed_dir / split / "labels"
    imgs = sorted(img_dir.glob("*.jpg"))
    if limit:
        imgs = imgs[:limit]
    if not imgs:
        raise FileNotFoundError(f"No images found under {img_dir}")

    sess = ort.InferenceSession(str(onnx_path), providers=[PROVIDERS["cpu"]])
    inp = sess.get_inputs()[0]
    H, W = int(inp.shape[2]), int(inp.shape[3])

    gt_all: dict[str, list[tuple[int, np.ndarray]]] = {}
    pred_all: dict[str, list[tuple[int, float, np.ndarray]]] = {}
    by_platform_gt: dict[str, dict[str, list[tuple[int, np.ndarray]]]] = defaultdict(dict)
    by_platform_pr: dict[str, dict[str, list[tuple[int, float, np.ndarray]]]] = defaultdict(dict)

    for img_p in imgs:
        im = Image.open(img_p).convert("RGB")
        iw, ih = im.size
        plat = "ios" if "_ios_" in img_p.stem else "android" if "_android_" in img_p.stem else "unknown"
        lbl_p = lbl_dir / f"{img_p.stem}.txt"
        gts: list[tuple[int, np.ndarray]] = []
        if lbl_p.exists():
            for line in lbl_p.read_text().splitlines():
                if not line.strip():
                    continue
                c, cx, cy, bw, bh = line.split()
                cx, cy, bw, bh = float(cx) * iw, float(cy) * ih, float(bw) * iw, float(bh) * ih
                gts.append((int(c), np.array([cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2], dtype=float)))

        canvas, sc, px, py = letterbox_np(im, W, H)
        x = np.asarray(canvas, dtype=np.float32).transpose(2, 0, 1)[None] / 255.0
        boxes, scores, clss = postprocess(sess.run(None, {inp.name: x})[0], conf=conf, iou=iou)
        preds: list[tuple[int, float, np.ndarray]] = []
        for (x1, y1, x2, y2), score, cls in zip(boxes, scores, clss):
            ox1 = max(0.0, (x1 - px) / sc)
            oy1 = max(0.0, (y1 - py) / sc)
            ox2 = min(float(iw), (x2 - px) / sc)
            oy2 = min(float(ih), (y2 - py) / sc)
            if ox2 > ox1 and oy2 > oy1:
                preds.append((int(cls), float(score), np.array([ox1, oy1, ox2, oy2], dtype=float)))

        gt_all[img_p.stem] = gts
        pred_all[img_p.stem] = preds
        by_platform_gt[plat][img_p.stem] = gts
        by_platform_pr[plat][img_p.stem] = preds

    overall = evaluate_predictions(gt_all, pred_all, names, iou_thresh=iou)
    by_plat = {
        plat: evaluate_predictions(by_platform_gt[plat], by_platform_pr[plat], names, iou_thresh=iou)["map50"]
        for plat in sorted(by_platform_gt)
    }
    report = {
        "generated_at": time.time(),
        "model": onnx_path.name,
        "split": split,
        "images": len(imgs),
        "by_platform_map50": by_plat,
        **overall,
    }
    out_dir = s.artifacts_dir / "benchmarks"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "accuracy.json").write_text(json.dumps(report, indent=2))
    return report


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--onnx", type=Path, required=True)
    ap.add_argument("--split", default="val")
    ap.add_argument("--limit", type=int)
    a = ap.parse_args()
    r = evaluate(a.onnx, split=a.split, limit=a.limit)
    print(json.dumps({k: r[k] for k in ("model", "images", "map50", "by_platform_map50", "size_recall")}, indent=2))


if __name__ == "__main__":
    main()
