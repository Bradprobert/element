"""UI-faithful synthetic augmentation for training samples.

Simulates real mobile capture conditions without distorting tap geometry or text orientation:
  - JPEG / H.264 stream compression artifacts (quality 55-88)
  - Subtle panel brightness / contrast / saturation jitter
  - Mild Gaussian sensor / encoder noise
  - Slight uniform scale + center pad/crop (with exact BBox coordinate transform)
Never flips horizontally or vertically (UI text and reading direction must remain intact).
"""

from __future__ import annotations

import io
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

from .schema import Annotation, BBox, Sample


def generate_variations(
    sample: Sample,
    out_dir: Path,
    rng: random.Random,
    n_variants: int = 2,
) -> list[Sample]:
    """Yield `n_variants` augmented Sample variants preserving `group_id` and setting `parent_id`."""
    if n_variants <= 0:
        return []
    out_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(sample.image_path) as im:
        base = im.convert("RGB")

    variants: list[Sample] = []
    w, h = base.size
    for idx in range(n_variants):
        img = base.copy()
        anns = [Annotation(bbox=a.bbox.model_copy(), raw_label=a.raw_label, class_name=a.class_name, confidence=a.confidence)
                for a in sample.annotations]

        # 1) Mild brightness / contrast / color jitter (simulates OLED/LCD & theme variance)
        if rng.random() < 0.85:
            img = ImageEnhance.Brightness(img).enhance(rng.uniform(0.88, 1.12))
            img = ImageEnhance.Contrast(img).enhance(rng.uniform(0.90, 1.12))
            img = ImageEnhance.Color(img).enhance(rng.uniform(0.85, 1.15))

        # 2) Subtle zoom-out / slight shift inside canvas (safe for tap geometry)
        if rng.random() < 0.5:
            s = rng.uniform(0.92, 0.99)
            nw, nh = max(1, round(w * s)), max(1, round(h * s))
            dx = rng.randint(0, max(0, w - nw))
            dy = rng.randint(0, max(0, h - nh))
            canvas = Image.new("RGB", (w, h), (18, 22, 34))
            canvas.paste(img.resize((nw, nh), Image.BILINEAR), (dx, dy))
            img = canvas
            sx, sy = nw / w, nh / h
            transformed: list[Annotation] = []
            for a in anns:
                nb = BBox(
                    x=a.bbox.x * sx + dx,
                    y=a.bbox.y * sy + dy,
                    width=a.bbox.width * sx,
                    height=a.bbox.height * sy,
                ).clipped(w, h)
                if nb is not None:
                    transformed.append(
                        Annotation(
                            bbox=nb,
                            raw_label=a.raw_label,
                            class_name=a.class_name,
                            confidence=a.confidence,
                        )
                    )
            anns = transformed

        # 3) Mild sensor / compression noise + JPEG roundtrip (matches H.264 / screencap streams)
        if rng.random() < 0.6:
            arr = np.asarray(img, dtype=np.int16)
            sigma = rng.uniform(1.5, 5.0)
            noise = np.random.default_rng(rng.randint(0, 2**31 - 1)).normal(0, sigma, arr.shape)
            arr = np.clip(arr + noise, 0, 255).astype(np.uint8)
            img = Image.fromarray(arr, mode="RGB")

        buf = io.BytesIO()
        q = rng.randint(58, 88)
        img.save(buf, format="JPEG", quality=q)
        vid = f"{sample.sample_id}__v{idx}"
        out_path = out_dir / f"{vid}.jpg"
        out_path.write_bytes(buf.getvalue())

        variants.append(
            Sample(
                image_path=out_path,
                width=w,
                height=h,
                annotations=anns,
                source=sample.source,
                group_id=sample.group_id,
                sample_id=vid,
                parent_id=sample.sample_id,
                meta={**sample.meta, "synthetic_variant": idx, "jpeg_quality": q},
            )
        )
    return variants
