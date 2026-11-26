"""Static-shape ONNX export for both fast_path and precision_path models.

TODO: torch.onnx.export (or ultralytics .export(format="onnx")) with fixed
input shapes (640x640 / 768x768), fixed opset, no dynamic axes.
"""


def export_fast_path():
    """TODO: export YOLOv8-nano checkpoint to fast_path.onnx."""
    raise NotImplementedError("TODO: implement export_fast_path")


def export_precision_path():
    """TODO: export MobileSAM + classifier checkpoints to ONNX."""
    raise NotImplementedError("TODO: implement export_precision_path")
