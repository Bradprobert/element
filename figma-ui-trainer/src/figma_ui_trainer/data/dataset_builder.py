"""Merge clean-room DataSources into YOLO train/val/calibration splits + 224^2 crops.

CLI (from figma-ui-trainer/):
    python -m figma_ui_trainer.data.dataset_builder ingest --source oss_dom [--limit N]
    python -m figma_ui_trainer.data.dataset_builder ingest --source figma_plugin [--limit N]
    python -m figma_ui_trainer.data.dataset_builder ingest --source figma_rest [--limit N]
    python -m figma_ui_trainer.data.dataset_builder build [--sources oss_dom figma_plugin] [--augment 1]

`ingest` caches raw-labeled samples to data/interim/<source>.jsonl (idempotent).
`build` maps raw labels -> 13-class taxonomy, splits BY GROUP (Figma file / template family)
with a stable hash, applies optional train-only synthetic augmentation, selects a stratified
calibration set, and writes data/processed/{train,val,calibration}/{images,labels},
data/processed/crops/{train,val}/<class>/*.jpg, dataset.yaml, and build_report.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import shutil
from collections import Counter, defaultdict
from collections.abc import Iterable, Iterator
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import yaml
from PIL import Image
from tqdm import tqdm

from ..config import Settings, get_settings
from ..labels import load_labels
from .schema import Sample
from .sources import SOURCES
from .synthetic import generate_variations

SPLITS = ("train", "val", "calibration")
DEFAULT_SOURCES = ("figma_rest", "figma_plugin", "oss_dom")


def ingest(source_name: str, settings: Settings | None = None, limit: int | None = None) -> Path:
    s = settings or get_settings()
    src = SOURCES[source_name](settings=s, **({"limit": limit} if limit else {}))
    s.data_interim_dir.mkdir(parents=True, exist_ok=True)
    out = s.data_interim_dir / f"{source_name}.jsonl"
    tmp = out.with_suffix(".jsonl.tmp")
    n = 0
    with open(tmp, "w") as f:
        for sample in tqdm(src.iter_samples(), mininterval=10, desc=f"ingest {source_name}"):
            f.write(sample.model_dump_json() + "\n")
            n += 1
    tmp.replace(out)
    print(f"{source_name}: {n} samples -> {out}")
    if hasattr(src, "skipped"):
        print("skipped:", src.skipped)
    return out


def read_jsonl(path: Path, limit: int | None = None) -> Iterator[Sample]:
    with open(path) as f:
        for i, line in enumerate(f):
            if limit and i >= limit:
                return
            if line.strip():
                yield Sample.model_validate_json(line)


def assign_split(group_id: str, seed: int, train: float, val: float) -> str:
    """Stable (sha256, not salted hash()) group-level split."""
    h = hashlib.sha256(f"{seed}:{group_id}".encode()).digest()
    u = int.from_bytes(h[:8], "big") / 2**64
    return "train" if u < train else "val" if u < train + val else "calibration"


def _u(key: str) -> float:
    return int.from_bytes(hashlib.sha256(key.encode()).digest()[:8], "big") / 2**64


def _stratified_calibration_ids(calib_samples: list[Sample], max_images: int) -> set[str]:
    """Select up to `max_images` calibration IDs proportionally across (source, platform)."""
    if len(calib_samples) <= max_images:
        return {x.sample_id for x in calib_samples}
    strata: dict[tuple[str, str], list[Sample]] = defaultdict(list)
    for x in calib_samples:
        strata[(x.source, str(x.meta.get("platform", "unknown")))].append(x)
    for k in strata:
        strata[k].sort(key=lambda x: _u("calib:" + x.sample_id))

    total = len(calib_samples)
    chosen: set[str] = set()
    # Proportional allocation with deterministic remainder pass
    remainders: list[tuple[float, tuple[str, str]]] = []
    for k, items in sorted(strata.items()):
        exact = max_images * len(items) / total
        take = min(len(items), int(exact))
        for item in items[:take]:
            chosen.add(item.sample_id)
        remainders.append((exact - take, k))

    for _, k in sorted(remainders, reverse=True):
        if len(chosen) >= max_images:
            break
        for item in strata[k]:
            if item.sample_id not in chosen:
                chosen.add(item.sample_id)
                break
    return chosen


def _map_annotations(sample: Sample, min_box_px: int, scale: float) -> list[tuple[str, tuple]]:
    """-> [(class_name, (x1,y1,x2,y2) in stored-image px)], deduped, size-filtered."""
    seen: set = set()
    out = []
    for a in sample.annotations:
        cls = a.class_name
        if cls is None:
            continue
        b = a.bbox.scaled(scale, scale)
        if b.width < min_box_px or b.height < min_box_px:
            continue
        key = (cls, round(b.x), round(b.y), round(b.x2), round(b.y2))
        if key in seen:
            continue
        seen.add(key)
        out.append((cls, (b.x, b.y, b.x2, b.y2)))
    return out


def _process(args: tuple) -> dict:
    """Worker: write YOLO image+label (+crops) for one sample. Top-level for pickling."""
    sample_json, split, out_dir, labels, cfg, crop_keep = args
    sample = Sample.model_validate_json(sample_json)
    labels = list(labels)
    res = {"sample_id": sample.sample_id, "split": split, "written": False, "classes": Counter(), "crops": Counter()}
    with Image.open(sample.image_path) as im:
        im = im.convert("RGB")
        full = im.copy()
    scale = min(1.0, cfg["max_image_side"] / max(full.size))
    stored = full.resize((round(full.width * scale), round(full.height * scale)), Image.LANCZOS) if scale < 1 else full
    boxes = _map_annotations(sample, cfg["min_box_px"], stored.width / sample.width)
    if not boxes:
        return res
    out = Path(out_dir)
    stem = sample.sample_id
    (out / split / "images").mkdir(parents=True, exist_ok=True)
    (out / split / "labels").mkdir(parents=True, exist_ok=True)
    stored.save(out / split / "images" / f"{stem}.jpg", quality=92)
    lines = []
    W, H = stored.size
    for cls, (x1, y1, x2, y2) in boxes:
        x1, y1, x2, y2 = max(0, x1), max(0, y1), min(W, x2), min(H, y2)
        lines.append(f"{labels.index(cls)} {(x1+x2)/2/W:.6f} {(y1+y2)/2/H:.6f} {(x2-x1)/W:.6f} {(y2-y1)/H:.6f}")
        res["classes"][cls] += 1
    (out / split / "labels" / f"{stem}.txt").write_text("\n".join(lines) + "\n")
    res["written"] = True

    if split in ("train", "val"):
        for i, (cls, _) in enumerate(boxes):
            if _u(f"{stem}:{i}") >= crop_keep.get(f"{split}:{cls}", 1.0):
                continue
            x1, y1, x2, y2 = (v / (stored.width / full.width) for v in boxes[i][1])
            bw, bh = x2 - x1, y2 - y1
            if min(bw, bh) < cfg["min_crop_px"]:
                continue
            px, py = bw * cfg["crop_pad_frac"], bh * cfg["crop_pad_frac"]
            crop = full.crop((max(0, x1 - px), max(0, y1 - py), min(full.width, x2 + px), min(full.height, y2 + py)))
            side = cfg["crop_size"]
            r = side / max(crop.size)
            crop = crop.resize((max(1, round(crop.width * r)), max(1, round(crop.height * r))), Image.BILINEAR)
            canvas = Image.new("RGB", (side, side), (114, 114, 114))
            canvas.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
            cdir = out / "crops" / split / cls
            cdir.mkdir(parents=True, exist_ok=True)
            canvas.save(cdir / f"{stem}_{i}.jpg", quality=90)
            res["crops"][cls] += 1
    return res


def build_dataset(
    source_names: Iterable[str] | None = None,
    settings: Settings | None = None,
    limit: int | None = None,
    workers: int | None = None,
    clean: bool = True,
    allow_missing: bool | None = None,
    augment: int = 0,
) -> dict:
    s = settings or get_settings()
    explicit = source_names is not None
    names = list(source_names or DEFAULT_SOURCES)
    if allow_missing is None:
        allow_missing = not explicit

    labels = load_labels()
    out = s.data_processed_dir
    if clean:
        for d in (*SPLITS, "crops"):
            shutil.rmtree(out / d, ignore_errors=True)
    out.mkdir(parents=True, exist_ok=True)

    # 1) load + map + split
    samples: list[Sample] = []
    loaded_sources: list[str] = []
    unmapped: dict[str, Counter] = defaultdict(Counter)
    dropped: dict[str, Counter] = defaultdict(Counter)
    for name in names:
        src = SOURCES[name](settings=s)
        path = s.data_interim_dir / f"{name}.jsonl"
        if not path.exists():
            if allow_missing:
                continue
            raise FileNotFoundError(f"{path} missing — run `ingest --source {name}` first")
        loaded_sources.append(name)
        for sample in read_jsonl(path, limit):
            for a in sample.annotations:
                cls, recognized = src.map_label(a.raw_label)
                a.class_name = cls
                if cls is None:
                    (dropped if recognized else unmapped)[name][a.raw_label.partition("|")[2] or a.raw_label] += 1
            samples.append(sample)

    if not samples:
        raise FileNotFoundError(
            f"No samples found under {s.data_interim_dir} for sources {names}. Run `ingest` first."
        )

    assert len({x.sample_id for x in samples}) == len(samples), "duplicate sample_id"
    split_of = {x.sample_id: assign_split(x.group_id, s.seed, s.split_train, s.split_val) for x in samples}

    # Optional train-only synthetic domain randomization
    if augment > 0:
        aug_dir = s.data_interim_dir / "augmented"
        if clean:
            shutil.rmtree(aug_dir, ignore_errors=True)
        rng = random.Random(s.seed)
        extra: list[Sample] = []
        for x in samples:
            if split_of[x.sample_id] == "train":
                for v in generate_variations(x, aug_dir, rng, n_variants=augment):
                    split_of[v.sample_id] = "train"
                    extra.append(v)
        samples.extend(extra)

    # 2) crop sampling probabilities (cap per class, computed on mapped totals)
    totals: Counter = Counter()
    for x in samples:
        sp = split_of[x.sample_id]
        if sp in ("train", "val"):
            for a in x.annotations:
                if a.class_name:
                    totals[f"{sp}:{a.class_name}"] += 1
    crop_keep = {
        k: min(1.0, (s.crop_max_per_class if k.startswith("train") else s.crop_max_per_class // 8) / v)
        for k, v in totals.items()
    }

    # 3) stratified calibration subset (<= N, deterministic)
    calib_samples = [x for x in samples if split_of[x.sample_id] == "calibration"]
    keep_calib = _stratified_calibration_ids(calib_samples, s.calibration_max_images)
    jobs = [x for x in samples if split_of[x.sample_id] != "calibration" or x.sample_id in keep_calib]

    cfg = {
        "max_image_side": s.max_image_side,
        "min_box_px": s.min_box_px,
        "min_crop_px": s.min_crop_px,
        "crop_pad_frac": s.crop_pad_frac,
        "crop_size": s.crop_size,
    }
    args = [(x.model_dump_json(), split_of[x.sample_id], str(out), labels, cfg, crop_keep) for x in jobs]
    workers = workers or max(1, (os.cpu_count() or 2) - 1)
    results = []
    if workers <= 1:
        for a in args:
            results.append(_process(a))
    else:
        with ProcessPoolExecutor(max_workers=workers) as ex:
            for r in tqdm(ex.map(_process, args, chunksize=16), total=len(args), mininterval=10, desc="write"):
                results.append(r)

    # 4) dataset.yaml + report
    (out / "dataset.yaml").write_text(
        yaml.safe_dump(
            {"path": str(out), "train": "train/images", "val": "val/images", "names": {i: n for i, n in enumerate(labels)}},
            sort_keys=False,
        )
    )
    src_of = {x.sample_id: x.source for x in samples}
    plat_of = {x.sample_id: str(x.meta.get("platform", "unknown")) for x in samples}
    per: dict = {sp: {"images": 0, "instances": Counter(), "by_source": Counter(), "by_platform": Counter()} for sp in SPLITS}
    crops: Counter = Counter()
    empty = 0
    for r in results:
        if not r["written"]:
            empty += 1
            continue
        p = per[r["split"]]
        p["images"] += 1
        p["instances"].update(r["classes"])
        p["by_source"][src_of[r["sample_id"]]] += 1
        p["by_platform"][plat_of[r["sample_id"]]] += 1
        crops.update({f"{r['split']}:{k}": v for k, v in r["crops"].items()})
    report = {
        "license": "Apache-2.0",
        "config": {k: (str(v) if isinstance(v, Path) else v) for k, v in s.model_dump().items() if k != "figma_api_token"},
        "sources": loaded_sources,
        "samples_loaded": len(samples),
        "samples_without_boxes": empty,
        "groups": len({x.group_id for x in samples}),
        "splits": {
            sp: {
                "images": v["images"],
                "instances": dict(v["instances"]),
                "by_source": dict(v["by_source"]),
                "by_platform": dict(v["by_platform"]),
            }
            for sp, v in per.items()
        },
        "crops": dict(crops),
        "dropped_by_mapping_top": {n: c.most_common(25) for n, c in dropped.items()},
        "unmapped_raw_labels_top": {n: c.most_common(40) for n, c in unmapped.items()},
    }
    (out / "build_report.json").write_text(json.dumps(report, indent=1))
    return report


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    pi = sub.add_parser("ingest")
    pi.add_argument("--source", required=True, choices=sorted(SOURCES))
    pi.add_argument("--limit", type=int)

    pb = sub.add_parser("build")
    pb.add_argument("--sources", nargs="+", choices=sorted(SOURCES), default=None)
    pb.add_argument("--limit", type=int)
    pb.add_argument("--workers", type=int)
    pb.add_argument("--augment", type=int, default=0, help="synthetic train variants per sample")
    a = ap.parse_args(argv)
    if a.cmd == "ingest":
        ingest(a.source, limit=a.limit)
    else:
        r = build_dataset(a.sources, limit=a.limit, workers=a.workers, augment=a.augment)
        print(json.dumps({k: r[k] for k in ("sources", "samples_loaded", "samples_without_boxes", "splits", "crops")}, indent=1))


def build_dataset_cli() -> None:
    main()


if __name__ == "__main__":
    main()
