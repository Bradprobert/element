"""Learning-curve experiment: train the same nano detector on nested subsets (4k/10k/20k images).

    python -m figma_ui_trainer.data.subsets                       # once: build subsets
    python -m figma_ui_trainer.models.fast_path.learning_curve    # runs 4k -> 10k -> 20k, resumable
    python -m figma_ui_trainer.dashboard                          # live status page

Per run: status.json (live), results.csv (ultralytics), final_eval.json (per-class AP on FULL val).
Compare runs at equal *images seen*, not equal epochs. Runs are sequential (shared label cache);
finished runs (final_eval.json) are skipped and interrupted runs resume from last.pt.
"""

from __future__ import annotations

import argparse
import json
import traceback
from pathlib import Path

import yaml

from ...config import get_settings
from .status import StatusWriter
from .train_yolo import CONFIG, pick_device

RUNS = ("4k", "10k", "20k")


def curve_dir() -> Path:
    return get_settings().artifacts_dir / "runs" / "curve"


def final_eval(best: Path, run_dir: Path, device: str, batch: int) -> dict:
    from ultralytics import YOLO

    s = get_settings()
    m = YOLO(str(best)).val(data=str(s.data_processed_dir / "subsets" / "curve_fullval.yaml"), imgsz=640,
                            batch=batch, device=device, plots=False, verbose=False, max_det=500, workers=0)
    names = m.names
    per = {}
    for i, c in enumerate(m.box.ap_class_index):
        per[names[int(c)]] = {"ap50": float(m.box.ap50[i]), "ap": float(m.box.ap[i]),
                              "p": float(m.box.p[i]), "r": float(m.box.r[i])}
    out = {"map50": float(m.box.map50), "map": float(m.box.map), "precision": float(m.box.mp),
           "recall": float(m.box.mr), "per_class": per}
    (run_dir / "final_eval.json").write_text(json.dumps(out, indent=1))
    return out


def run_one(size: str, epochs: int, batch: int, workers: int, device: str) -> None:
    from ultralytics import YOLO

    s = get_settings()
    run_dir = curve_dir() / size
    if (run_dir / "final_eval.json").exists():
        print(f"[{size}] already done, skipping")
        return
    cfg = yaml.safe_load(CONFIG.read_text())
    model_name = cfg.pop("model")
    cfg.update(epochs=epochs, batch=batch)
    data = s.data_processed_dir / "subsets" / f"curve_{size}.yaml"
    if not data.exists():
        raise FileNotFoundError(f"{data} missing — run `python -m figma_ui_trainer.data.subsets` first")
    last = run_dir / "weights" / "last.pt"
    status = StatusWriter(run_dir, f"lc_{size}", epochs, 0, device)
    try:
        if last.exists():
            model = YOLO(str(last))
            status.attach(model)
            model.train(resume=True, device=device, workers=workers)
        else:
            model = YOLO(model_name)
            status.attach(model)
            model.train(data=str(data), project=str(curve_dir()), name=size, exist_ok=True, device=device,
                        workers=workers, seed=s.seed, deterministic=False, plots=False, **cfg)
        status.set_state("evaluating")
        final_eval(run_dir / "weights" / "best.pt", run_dir, device, batch)
        status.set_state("done")
    except BaseException as e:  # noqa: BLE001 - record then re-raise so the failure is visible
        status.set_state("failed", f"{type(e).__name__}: {e}\n{traceback.format_exc()[-1500:]}")
        raise


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--epochs", type=int, default=30)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--workers", type=int, default=0)
    ap.add_argument("--device")
    ap.add_argument("--only", nargs="+", choices=RUNS)
    a = ap.parse_args()
    device = a.device or pick_device()
    for size in (a.only or RUNS):
        run_one(size, a.epochs, a.batch, a.workers, device)


if __name__ == "__main__":
    main()
