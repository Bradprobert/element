"""OpenSourceDomSource: Playwright-rendered mobile screens from open-source UI libraries.

Reads batch manifests (`samples.jsonl`) written by `data-factory/dom-synth/` under
`data/raw/oss_dom/`. Every element carries exact `getBoundingClientRect()` coordinates
in image pixel space (scaled by DPR) and explicit `data-ui-class` labels.
"""

from __future__ import annotations

import json
from collections.abc import Iterator
from pathlib import Path

from PIL import Image

from ...config import Settings, get_settings
from ...labels import load_mapper
from ..schema import Annotation, BBox, Sample
from .base import DataSource


class OpenSourceDomSource(DataSource):
    name = "oss_dom"

    def __init__(self, settings: Settings | None = None, limit: int | None = None):
        self.s = settings or get_settings()
        self.root = self.s.oss_dom_dir
        self.limit = limit
        self._mapper = load_mapper("oss_dom", self.s.mappings_dir)
        self.skipped = {"missing_image": 0, "invalid_record": 0}

    def map_label(self, raw_label: str) -> tuple[str | None, bool]:
        return self._mapper.map(raw_label)

    def iter_samples(self) -> Iterator[Sample]:
        if not self.root.exists():
            return
        n = 0
        for jsonl_path in sorted(self.root.rglob("samples.jsonl")):
            batch_dir = jsonl_path.parent
            with open(jsonl_path) as f:
                for line in f:
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        rec = json.loads(line)
                        img_path = Path(rec["image_path"])
                        if not img_path.is_absolute():
                            img_path = batch_dir / img_path
                    except (KeyError, TypeError, ValueError):
                        self.skipped["invalid_record"] += 1
                        continue
                    if not img_path.exists():
                        self.skipped["missing_image"] += 1
                        continue

                    w = int(rec.get("width") or 0)
                    h = int(rec.get("height") or 0)
                    if w <= 0 or h <= 0:
                        with Image.open(img_path) as im:
                            w, h = im.size

                    anns: list[Annotation] = []
                    for el in rec.get("elements") or []:
                        bx, by, bw, bh = el["bbox"]
                        box = BBox(x=float(bx), y=float(by), width=float(bw), height=float(bh)).clipped(w, h)
                        if box is None:
                            continue
                        raw_label = str(el.get("raw_label") or el.get("aria_role") or "")
                        if raw_label:
                            anns.append(Annotation(bbox=box, raw_label=raw_label))

                    yield Sample(
                        image_path=img_path,
                        width=w,
                        height=h,
                        annotations=anns,
                        source=self.name,
                        group_id=str(rec.get("group_id") or rec["sample_id"]),
                        sample_id=str(rec["sample_id"]),
                        meta={
                            "platform": rec.get("platform", "android"),
                            "library": rec.get("library", "unknown"),
                            "theme": rec.get("theme", "light"),
                            "archetype": rec.get("archetype", "unknown"),
                            "license": rec.get("license", "Apache-2.0"),
                        },
                    )
                    n += 1
                    if self.limit and n >= self.limit:
                        return
