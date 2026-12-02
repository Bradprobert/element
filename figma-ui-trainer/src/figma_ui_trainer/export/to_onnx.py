"""Static-shape ONNX export for fast_path (and future precision_path) models.

    python -m figma_ui_trainer.export.to_onnx --weights artifacts/runs/fast_path/weights/best.pt --out artifacts/v0.1.0/fast_path.onnx
"""

from __future__ import annotations

import argparse
from pathlib import Path

from ..config import get_settings


def export_fast_path(
    weights: Path | None = None,
    out_path: Path | None = None,
    width: int | None = None,
    height: int | None = None,
    opset: int | None = None,
    simplify: bool = True,
) -> Path:
    """Export YOLOv8-nano checkpoint to static-shape ONNX [1, 3, H, W]."""
    from ultralytics import YOLO

    s = get_settings()
    w_default, h_default = s.fast_path_input_size
    W, H = width or w_default, height or h_default
    op = opset or s.onnx_opset

    ckpt = Path(weights) if weights else (s.artifacts_dir / "runs" / "fast_path" / "weights" / "best.pt")
    if not ckpt.exists():
        raise FileNotFoundError(f"Checkpoint not found: {ckpt}")

    exported = Path(
        YOLO(str(ckpt)).export(
            format="onnx",
            imgsz=(H, W),  # ultralytics takes (height, width)
            opset=op,
            dynamic=False,
            simplify=simplify,
        )
    )
    dst = Path(out_path) if out_path else (s.artifacts_dir / "v0.1.0" / "fast_path.onnx")
    dst.parent.mkdir(parents=True, exist_ok=True)
    if exported.resolve() != dst.resolve():
        exported.replace(dst)
    return dst


def export_precision_path():
    """Phase 2: export MobileSAM + MobileNetV3-Small checkpoints to ONNX."""
    raise NotImplementedError("Precision path ONNX export is scheduled for Phase 2")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--width", type=int)
    ap.add_argument("--height", type=int)
    ap.add_argument("--opset", type=int)
    ap.add_argument("--no-simplify", action="store_true")
    a = ap.parse_args()
    print(export_fast_path(a.weights, a.out, a.width, a.height, a.opset, not a.no_simplify))


if __name__ == "__main__":
    main()
