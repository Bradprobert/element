"""Static INT8 QDQ quantization using the stratified calibration split.

    python -m figma_ui_trainer.export.quantize_int8 --onnx artifacts/v0.1.0/fast_path.onnx --out artifacts/v0.1.0/fast_path_int8.onnx
"""

from __future__ import annotations

import argparse
import tempfile
from pathlib import Path

import numpy as np
import onnx
from PIL import Image

from ..config import get_settings
from ..eval.latency_bench import letterbox_np


class ImageFolderCalibrationReader:
    """Streams static-letterboxed [1, 3, H, W] float32 calibration samples."""

    def __init__(self, image_dir: Path, input_name: str, width: int, height: int, max_images: int = 500):
        self.input_name = input_name
        self.width = width
        self.height = height
        exts = ("*.jpg", "*.jpeg", "*.png")
        paths: list[Path] = []
        for pat in exts:
            paths.extend(sorted(image_dir.glob(pat)))
        self.paths = paths[:max_images]
        self._iter = iter(self.paths)

    def get_next(self) -> dict[str, np.ndarray] | None:
        try:
            p = next(self._iter)
        except StopIteration:
            return None
        with Image.open(p) as im:
            canvas, _, _, _ = letterbox_np(im.convert("RGB"), self.width, self.height)
        x = np.asarray(canvas, dtype=np.float32).transpose(2, 0, 1)[None] / 255.0
        return {self.input_name: np.ascontiguousarray(x)}

    def rewind(self) -> None:
        self._iter = iter(self.paths)


def quantize(
    onnx_path: str | Path,
    out_path: str | Path | None = None,
    calibration_dir: Path | None = None,
    max_images: int = 200,
) -> Path:
    """Produce a static QDQ INT8-quantized ONNX model, returning the output path."""
    import onnxruntime as ort
    from onnxruntime.quantization import CalibrationMethod, QuantFormat, QuantType, quantize_static
    from onnxruntime.quantization.shape_inference import quant_pre_process

    s = get_settings()
    src = Path(onnx_path)
    dst = Path(out_path) if out_path else src.with_name(f"{src.stem}_int8.onnx")
    dst.parent.mkdir(parents=True, exist_ok=True)
    calib = Path(calibration_dir) if calibration_dir else (s.data_processed_dir / "calibration" / "images")
    if not calib.exists() or not any(calib.iterdir()):
        raise FileNotFoundError(f"Calibration images missing under {calib}")

    sess = ort.InferenceSession(str(src), providers=["CPUExecutionProvider"])
    inp = sess.get_inputs()[0]
    H, W = int(inp.shape[2]), int(inp.shape[3])

    reader = ImageFolderCalibrationReader(calib, inp.name, W, H, max_images=max_images)
    with tempfile.TemporaryDirectory() as tmpdir:
        prep_path = Path(tmpdir) / "prep.onnx"
        quant_pre_process(str(src), str(prep_path), skip_symbolic_shape=False)
        prep_model = onnx.load(str(prep_path))
        nodes_to_exclude = [n.name for n in prep_model.graph.node if "/model.22/" in n.name]

        quantize_static(
            model_input=str(prep_path),
            model_output=str(dst),
            calibration_data_reader=reader,
            quant_format=QuantFormat.QDQ,
            activation_type=QuantType.QUInt8,
            weight_type=QuantType.QInt8,
            op_types_to_quantize=["Conv", "MatMul"],
            nodes_to_exclude=nodes_to_exclude,
            calibrate_method=CalibrationMethod.MinMax,
            extra_options={"ActivationSymmetric": False, "WeightSymmetric": True},
        )
    return dst


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--onnx", type=Path, required=True)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--calib-dir", type=Path)
    ap.add_argument("--max-images", type=int, default=200)
    a = ap.parse_args()
    print(quantize(a.onnx, a.out, a.calib_dir, a.max_images))


if __name__ == "__main__":
    main()
