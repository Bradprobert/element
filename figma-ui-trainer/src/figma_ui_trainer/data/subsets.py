"""Nested, class-coverage-driven training subsets for the learning-curve experiment.

    python -m figma_ui_trainer.data.subsets            # writes data/processed/subsets/*

S4k  subset of S10k subset of S20k. S4k/S10k are chosen greedily, rarest unmet class first,
until every class has >= min(T, available) instances (T=3000 / 10000); S20k pads S10k
with seeded random images.
"""

from __future__ import annotations

import json
import random
import re
from collections import Counter
from pathlib import Path

import yaml

from ..config import Settings, get_settings
from ..labels import load_labels

TRAIN_SUBSETS = {"4k": (3000, None), "10k": (10000, None), "20k": (None, 20000)}
VAL_SMALL_T, VAL_SMALL_N = 150, 1500


def load_index(split_dir: Path, names: list[str]) -> dict[str, Counter]:
    """image stem -> Counter(class name) for one processed split."""
    out: dict[str, Counter] = {}
    for f in sorted((split_dir / "labels").glob("*.txt")):
        c: Counter = Counter()
        for line in f.read_text().splitlines():
            if line.strip():
                c[names[int(line.split()[0])]] += 1
        out[f.stem] = c
    return out


def load_groups(interim_dir: Path, sources=("figma_rest", "figma_plugin", "oss_dom")) -> dict[str, str]:
    groups: dict[str, str] = {}
    for src in sources:
        p = interim_dir / f"{src}.jsonl"
        if not p.exists():
            continue
        with open(p) as f:
            for line in f:
                m, g = re.search(r'"sample_id":"([^"]+)"', line), re.search(r'"group_id":"([^"]+)"', line)
                if m and g:
                    groups[m.group(1)] = g.group(1)
    return groups


def greedy_extend(index: dict[str, Counter], chosen: list[str], target: int | None, rng: random.Random) -> list[str]:
    """Add images until every class reaches min(target, total) instances (rarest class first)."""
    chosen = list(chosen)
    total: Counter = Counter()
    for c in index.values():
        total.update(c)
    need = {k: min(target, v) for k, v in total.items()}
    have: Counter = Counter()
    for s in chosen:
        have.update(index[s])
    taken = set(chosen)
    by_class: dict[str, list[str]] = {k: [] for k in total}
    for s in sorted(index):
        for k in index[s]:
            by_class[k].append(s)
    for k in by_class:
        rng.shuffle(by_class[k])

    def unmet():
        return [k for k in need if have[k] < need[k]]

    while unmet():
        k = min(unmet(), key=lambda c: total[c])
        cands = [s for s in by_class[k] if s not in taken][:400]
        if not cands:
            need[k] = have[k]
            continue
        best = max(cands, key=lambda s: sum(min(n, max(0, need[c] - have[c])) for c, n in index[s].items()))
        chosen.append(best)
        taken.add(best)
        have.update(index[best])
    return chosen


def pad_random(index: dict[str, Counter], chosen: list[str], n: int, rng: random.Random) -> list[str]:
    rest = sorted(set(index) - set(chosen))
    rng.shuffle(rest)
    return list(chosen) + rest[: max(0, n - len(chosen))]


def build_subsets(settings: Settings | None = None) -> dict:
    s = settings or get_settings()
    names = list(load_labels())
    root = s.data_processed_dir
    out = root / "subsets"
    out.mkdir(parents=True, exist_ok=True)
    rng = random.Random(s.seed)
    train_idx = load_index(root / "train", names)
    val_idx = load_index(root / "val", names)
    groups = load_groups(s.data_interim_dir)

    def path(split: str, stem: str) -> str:
        return str((root / split / "images" / f"{stem}.jpg").resolve())

    meta: dict = {"seed": s.seed, "subsets": {}}
    chosen: list[str] = []
    for name, (target, total_images) in TRAIN_SUBSETS.items():
        chosen = greedy_extend(train_idx, chosen, target, rng) if target else pad_random(train_idx, chosen, total_images, rng)
        (out / f"train_{name}.txt").write_text("\n".join(path("train", x) for x in chosen) + "\n")
        inst: Counter = Counter()
        for x in chosen:
            inst.update(train_idx[x])
        meta["subsets"][name] = {
            "images": len(chosen),
            "groups": len({groups.get(x, x) for x in chosen}),
            "sources": dict(Counter(x.split("_")[0] for x in chosen)),
            "instances": {k: inst.get(k, 0) for k in names},
        }

    val_small = greedy_extend(val_idx, [], VAL_SMALL_T, random.Random(s.seed))
    val_small = pad_random(val_idx, val_small, VAL_SMALL_N, random.Random(s.seed))
    (out / "val_small.txt").write_text("\n".join(path("val", x) for x in val_small) + "\n")
    (out / "val_full.txt").write_text("\n".join(path("val", x) for x in sorted(val_idx)) + "\n")
    vi: Counter = Counter()
    for x in val_small:
        vi.update(val_idx[x])
    meta["val_small"] = {"images": len(val_small), "instances": {k: vi.get(k, 0) for k in names}}
    meta["val_full"] = {"images": len(val_idx)}

    names_map = {i: n for i, n in enumerate(names)}
    for name in TRAIN_SUBSETS:
        (out / f"curve_{name}.yaml").write_text(
            yaml.safe_dump(
                {"path": str(root), "train": str(out / f"train_{name}.txt"), "val": str(out / "val_small.txt"), "names": names_map},
                sort_keys=False,
            )
        )
    (out / "curve_fullval.yaml").write_text(
        yaml.safe_dump(
            {"path": str(root), "train": str(out / "train_4k.txt"), "val": str(out / "val_full.txt"), "names": names_map},
            sort_keys=False,
        )
    )
    (out / "subsets.json").write_text(json.dumps(meta, indent=1))
    return meta


if __name__ == "__main__":
    m = build_subsets()
    for k, v in m["subsets"].items():
        print(k, v["images"], "images,", v["groups"], "groups")
    print("val_small", m["val_small"]["images"], "rare:", {k: m["val_small"]["instances"][k] for k in ("tab", "dropdown", "spinner", "toggle")})
