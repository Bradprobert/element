"""MobileSAM wrapper/export: class-agnostic region proposals/masks -> boxes.

TODO: wrap a pretrained MobileSAM checkpoint, expose an export-friendly
forward() with static input shape for export/to_onnx.py.
"""


def load_mobile_sam():
    """TODO: load/wrap pretrained MobileSAM checkpoint."""
    raise NotImplementedError("TODO: implement load_mobile_sam")
