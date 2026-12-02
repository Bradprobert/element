"""Image decoding, static portrait letterboxing, and NCHW float32 tensorization."""

from __future__ import annotations

import base64
import io
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image


@dataclass(frozen=True)
class LetterboxInfo:
    orig_w: int
    orig_h: int
    target_w: int
    target_h: int
    scale: float
    pad_left: int
    pad_top: int
    pad_right: int
    pad_bottom: int


def decode_image(
    image_path: str | Path | None = None,
    image_base64: str | None = None,
    raw_bytes: bytes | None = None,
) -> Image.Image:
    """Decode an image file path, base64 data URI/string, or raw encoded bytes to RGB PIL Image."""
    if raw_bytes is not None:
        return Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    if image_path:
        return Image.open(Path(image_path)).convert("RGB")
    if image_base64:
        b64 = image_base64.split(",", 1)[-1] if "," in image_base64 and image_base64.startswith("data:") else image_base64
        return Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
    raise ValueError("Provide either image_path or image_base64")


def letterbox_image(im: Image.Image, target_w: int, target_h: int) -> tuple[Image.Image, LetterboxInfo]:
    """Resize preserving aspect ratio and pad to static (target_w, target_h) with gray (114,114,114)."""
    ow, oh = im.size
    scale = min(target_w / ow, target_h / oh)
    nw, nh = max(1, round(ow * scale)), max(1, round(oh * scale))
    pad_left = (target_w - nw) // 2
    pad_top = (target_h - nh) // 2
    pad_right = target_w - nw - pad_left
    pad_bottom = target_h - nh - pad_top
    canvas = Image.new("RGB", (target_w, target_h), (114, 114, 114))
    resized = im.resize((nw, nh), Image.Resampling.BILINEAR)
    canvas.paste(resized, (pad_left, pad_top))
    info = LetterboxInfo(
        orig_w=ow,
        orig_h=oh,
        target_w=target_w,
        target_h=target_h,
        scale=scale,
        pad_left=pad_left,
        pad_top=pad_top,
        pad_right=pad_right,
        pad_bottom=pad_bottom,
    )
    return canvas, info


def prepare_input_tensor(im: Image.Image, target_w: int, target_h: int) -> tuple[np.ndarray, LetterboxInfo]:
    """Convert PIL RGB image -> contiguous [1, 3, target_h, target_w] float32 normalized to [0, 1]."""
    canvas, info = letterbox_image(im, target_w, target_h)
    arr = np.asarray(canvas, dtype=np.float32)
    tensor = np.ascontiguousarray(arr.transpose(2, 0, 1)[None] / 255.0)
    return tensor, info
