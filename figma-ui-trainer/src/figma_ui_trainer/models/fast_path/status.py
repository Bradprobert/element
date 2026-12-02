"""Atomic training-status writer (read by the web dashboard) + ultralytics callback wiring."""

from __future__ import annotations

import json
import os
import time
from pathlib import Path

WRITE_EVERY_S = 1.0


def _f(x):
    try:
        return round(float(x), 5)
    except (TypeError, ValueError):
        return None


class StatusWriter:
    """Writes <run_dir>/status.json via tmp file + os.replace (readers never see a partial file)."""

    def __init__(self, run_dir: Path, name: str, total_epochs: int, train_images: int, device: str):
        self.path = Path(run_dir) / "status.json"
        self.path.parent.mkdir(parents=True, exist_ok=True)
        prev = {}
        if self.path.exists():
            try:
                prev = json.loads(self.path.read_text())
            except ValueError:
                prev = {}
        self.s = {
            "name": name, "state": "starting", "pid": os.getpid(), "device": device,
            "epochs": total_epochs, "epoch": 0, "batch": 0, "batches": 0, "batch_size": 0,
            "train_images": train_images, "images_seen": 0, "loss": {}, "img_per_s": None,
            "elapsed_s": prev.get("elapsed_s", 0.0), "eta_s": None, "started": time.time(),
            "history": prev.get("history", []), "error": None,
        }
        self._last_write = 0.0
        self._t_run = time.time()
        self._elapsed_base = self.s["elapsed_s"]
        self._ema = None
        self._t_batch = None

    def write(self, force: bool = False) -> None:
        now = time.time()
        if not force and now - self._last_write < WRITE_EVERY_S:
            return
        self.s["updated"] = now
        self.s["elapsed_s"] = round(self._elapsed_base + now - self._t_run, 1)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.s))
        os.replace(tmp, self.path)
        self._last_write = now

    # ---- ultralytics callbacks (trainer is passed in) ----
    def on_train_start(self, tr):
        self.s["state"] = "running"
        self.s["batch_size"] = int(tr.batch_size)
        self.s["batches"] = len(tr.train_loader)
        self.s["train_images"] = len(tr.train_loader.dataset)
        # drop any history at/after the epoch we resume from
        self.s["history"] = [h for h in self.s["history"] if h["epoch"] <= tr.start_epoch]
        self.write(True)

    def on_train_epoch_start(self, tr):
        self.s["epoch"] = tr.epoch + 1
        self.s["batch"] = 0
        self._t_batch = time.time()

    def on_train_batch_end(self, tr):
        now = time.time()
        self.s["batch"] += 1
        n = self.s["batch_size"] or 1
        self.s["images_seen"] = tr.epoch * self.s["train_images"] + self.s["batch"] * n
        if self._t_batch is not None:
            ips = n / max(now - self._t_batch, 1e-6)
            self._ema = ips if self._ema is None else 0.9 * self._ema + 0.1 * ips
            self.s["img_per_s"] = round(self._ema, 2)
        self._t_batch = now
        tl = getattr(tr, "tloss", None)
        if isinstance(tl, dict):
            self.s["loss"] = {k: _f(v) for k, v in tl.items()}
        if self._ema:
            remaining = (self.s["epochs"] - tr.epoch - 1) * self.s["train_images"] + (self.s["batches"] - self.s["batch"]) * n
            self.s["eta_s"] = round(remaining / self._ema)
        self.write()

    def on_fit_epoch_end(self, tr):
        m = tr.metrics or {}
        rec = {
            "epoch": tr.epoch + 1, "images_seen": (tr.epoch + 1) * self.s["train_images"],
            "map50": _f(m.get("metrics/mAP50(B)")), "map": _f(m.get("metrics/mAP50-95(B)")),
            "precision": _f(m.get("metrics/precision(B)")), "recall": _f(m.get("metrics/recall(B)")),
            "val_box": _f(m.get("val/box_loss")), "val_cls": _f(m.get("val/cls_loss")),
            "train_loss": dict(self.s["loss"]), "t": round(time.time(), 1),
        }
        self.s["history"] = [h for h in self.s["history"] if h["epoch"] != rec["epoch"]] + [rec]
        self.write(True)

    def on_train_end(self, tr):
        self.s["state"] = "trained"
        self.write(True)

    def attach(self, model) -> None:
        for ev in ("on_train_start", "on_train_epoch_start", "on_train_batch_end", "on_fit_epoch_end", "on_train_end"):
            model.add_callback(ev, getattr(self, ev))

    def set_state(self, state: str, error: str | None = None) -> None:
        self.s["state"] = state
        self.s["error"] = error
        self.write(True)
