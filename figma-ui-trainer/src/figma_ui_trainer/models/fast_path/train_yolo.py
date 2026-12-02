"""YOLOv8-nano fast-path training via ultralytics (static 640x640).

    python -m figma_ui_trainer.models.fast_path.train_yolo --epochs 1 --fraction 0.02 --name smoke
    python -m figma_ui_trainer.models.fast_path.train_yolo            # full run from config_yolo.yaml

Requires the `train` extra (uv pip install -e ".[train]"). Weights/logs go to
artifacts/runs/<name>/ (gitignored); `best.pt` feeds export/to_onnx.py.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import yaml

from ...config import get_settings

CONFIG = Path(__file__).with_name("config_yolo.yaml")


def pick_device() -> str:
    import torch

    if torch.cuda.is_available():
        return "0"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def train(epochs: int | None = None, fraction: float = 1.0, name: str = "fast_path",
          batch: int | None = None, device: str | None = None, workers: int = 4,
          weights: str | None = None) -> Path:
    from ultralytics import YOLO  # heavy import, keep lazy

    s = get_settings()
    cfg = yaml.safe_load(CONFIG.read_text())
    model_name = weights or cfg.pop("model")
    cfg.pop("model", None)
    if epochs is not None:
        cfg["epochs"] = epochs
    if batch is not None:
        cfg["batch"] = batch
    data = s.data_processed_dir / "dataset.yaml"
    if not data.exists():
        raise FileNotFoundError(f"{data} missing — run the dataset builder first")
    model = YOLO(model_name)
    model.train(
        data=str(data), project=str(s.artifacts_dir / "runs"), name=name, exist_ok=True,
        device=device or pick_device(), fraction=fraction, workers=workers, seed=s.seed,
        deterministic=False, plots=False, **cfg,
    )
    return s.artifacts_dir / "runs" / name / "weights" / "best.pt"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--epochs", type=int)
    ap.add_argument("--fraction", type=float, default=1.0, help="fraction of train set (smoke runs)")
    ap.add_argument("--name", default="fast_path")
    ap.add_argument("--batch", type=int)
    ap.add_argument("--device")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--weights", help="pretrained .pt to fine-tune from (default: scratch yolov8n.yaml)")
    a = ap.parse_args()
    print(train(a.epochs, a.fraction, a.name, a.batch, a.device, a.workers, a.weights))


if __name__ == "__main__":
    main()
