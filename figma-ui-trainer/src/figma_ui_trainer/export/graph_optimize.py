"""Graph-level ONNX optimization pass using onnxoptimizer and/or the
onnxruntime transformer optimizer tool.

TODO: run optimizer passes (constant folding, op fusion) on exported ONNX
graphs before quantization.
"""


def optimize(onnx_path: str) -> str:
    """TODO: optimize the ONNX graph in-place/to a new path, return the path."""
    raise NotImplementedError("TODO: implement optimize")
