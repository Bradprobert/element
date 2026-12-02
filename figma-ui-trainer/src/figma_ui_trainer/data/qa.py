"""QA for built datasets: overlay renderer + automated integrity & leakage checks.

    python -m figma_ui_trainer.data.qa overlay [--n 40] [--split train]
    python -m figma_ui_trainer.data.qa check
"""

from __future__ import annotations

import argparse
import json
import random
from collections import Counter, defaultdict
from pathlib import Path

from PIL import Image, ImageDraw

from ..config import get_settings
from ..labels import load_labels

COLORS = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6",
          "#bfef45", "#469990", "#9a6324", "#800000", "#000075", "#10b981"]


def draw_overlay(image_path: Path, label_path: Path, out_path: Path, labels: list[str]) -> None:
    im = Image.open(image_path).convert("RGB")
    d = ImageDraw.Draw(im)
    W, H = im.size
    for line in label_path.read_text().splitlines():
        if not line.strip():
            continue
        c, cx, cy, w, h = line.split()
        c, cx, cy, w, h = int(c), float(cx) * W, float(cy) * H, float(w) * W, float(h) * H
        col = COLORS[c % len(COLORS)]
        d.rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], outline=col, width=3)
        d.text((cx - w / 2 + 3, cy - h / 2 + 2), labels[c], fill=col)
    im.save(out_path, quality=85)


def overlay(n: int = 40, split: str = "train", seed: int = 0, out_dir: Path | None = None) -> Path:
    s = get_settings()
    root = s.data_processed_dir
    out = out_dir or (s.data_interim_dir / "qa")
    out.mkdir(parents=True, exist_ok=True)
    labels = list(load_labels())
    imgs = sorted((root / split / "images").glob("*.jpg"))
    by_src: dict[str, list[Path]] = {}
    for p in imgs:
        by_src.setdefault(p.stem.split("_")[0], []).append(p)
    rng = random.Random(seed)
    for _, items in by_src.items():
        for p in rng.sample(items, min(n, len(items))):
            draw_overlay(p, root / split / "labels" / f"{p.stem}.txt", out / f"{p.stem}.jpg", labels)
    return out


def _group_map(interim_dir: Path) -> dict[str, str]:
    groups: dict[str, str] = {}
    if not interim_dir.exists():
        return groups
    for p in sorted(interim_dir.glob("*.jsonl")):
        with open(p) as f:
            for line in f:
                if not line.strip():
                    continue
                rec = json.loads(line)
                groups[rec["sample_id"]] = rec["group_id"]
    return groups


def check(min_train_instances: int = 200) -> dict:
    """Integrity checks; returns {"errors": [...], "warnings": [...], ...}."""
    s = get_settings()
    root = s.data_processed_dir
    n_classes = len(load_labels())
    errors, warnings = [], []
    stems: dict[str, list[str]] = {}
    inst: Counter = Counter()
    for split in ("train", "val", "calibration"):
        for img in (root / split / "images").glob("*.jpg"):
            stems.setdefault(img.stem, []).append(split)
            lbl = root / split / "labels" / f"{img.stem}.txt"
            if not lbl.exists():
                errors.append(f"missing label for {split}/{img.name}")
                continue
            for line in lbl.read_text().splitlines():
                if not line.strip():
                    continue
                parts = line.split()
                try:
                    c, *v = int(parts[0]), *map(float, parts[1:])
                except (ValueError, IndexError):
                    errors.append(f"unparseable line in {lbl}")
                    break
                if not (0 <= c < n_classes) or len(v) != 4 or not all(0 <= x <= 1 for x in v):
                    errors.append(f"bad values in {lbl}: {line}")
                    break
                if split == "train":
                    inst[c] += 1

    dup = [k for k, v in stems.items() if len(v) > 1]
    if dup:
        errors.append(f"{len(dup)} images in >1 split, e.g. {dup[:3]}")

    # Check group leakage across splits via interim JSONL mapping
    groups = _group_map(s.data_interim_dir)
    if groups:
        group_splits: dict[str, set[str]] = defaultdict(set)
        for stem, splits in stems.items():
            base_id = stem.split("__v")[0]
            gid = groups.get(base_id)
            if gid:
                group_splits[gid].update(splits)
        leaked = [g for g, sp in group_splits.items() if len(sp) > 1]
        if leaked:
            errors.append(f"{len(leaked)} groups straddle splits, e.g. {leaked[:3]}")

    names = load_labels()
    for i, name in enumerate(names):
        if inst[i] < min_train_instances:
            warnings.append(f"class '{name}' has only {inst[i]} train instances (<{min_train_instances})")
    return {
        "errors": errors[:50],
        "n_errors": len(errors),
        "warnings": warnings,
        "train_instances": {names[i]: inst[i] for i in range(n_classes)},
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    po = sub.add_parser("overlay")
    po.add_argument("--n", type=int, default=40)
    po.add_argument("--split", default="train")
    sub.add_parser("check")
    a = ap.parse_args()
    if a.cmd == "overlay":
        print(overlay(a.n, a.split))
    else:
        print(json.dumps(check(), indent=1))


if __name__ == "__main__":
    main()
