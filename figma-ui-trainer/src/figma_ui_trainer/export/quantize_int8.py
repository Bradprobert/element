"""Static INT8 quantization using the calibration dataset from
data/processed/calibration/.

TODO: implement onnxruntime.quantization.quantize_static with a
CalibrationDataReader built from data/processed/calibration/.
"""


def quantize(onnx_path: str) -> str:
    """TODO: produce an INT8-quantized ONNX model, return the output path."""
    raise NotImplementedError("TODO: implement quantize")
