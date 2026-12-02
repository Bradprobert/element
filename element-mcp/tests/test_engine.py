import base64
import io

import numpy as np
from PIL import Image

from element_mcp.engine.postprocess import (
    decode_and_nms,
    merge_overlaps,
    render_wireframe_svg,
    rescale_to_device,
    to_compact_prompt_list,
    to_tap_only_list,
)
from element_mcp.engine.preprocess import decode_image, letterbox_image, prepare_input_tensor


def test_letterbox_and_tensor_shape_portrait_384x640():
    im = Image.new("RGB", (1080, 2400), (10, 20, 30))
    tensor, lb = prepare_input_tensor(im, 384, 640)
    assert tensor.shape == (1, 3, 640, 384)
    assert tensor.dtype == np.float32
    assert lb.target_w == 384 and lb.target_h == 640
    assert lb.pad_top == 0 and lb.pad_left > 0


def test_decode_image_base64_and_data_uri():
    im = Image.new("RGB", (32, 64), (200, 100, 50))
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode()
    out1 = decode_image(image_base64=b64)
    out2 = decode_image(image_base64=f"data:image/png;base64,{b64}")
    assert out1.size == (32, 64) and out2.size == (32, 64)


def test_decode_nms_rescale_android_and_ios_points():
    im = Image.new("RGB", (1170, 2532), (0, 0, 0))
    _, lb = letterbox_image(im, 384, 640)
    # Build synthetic [1, 4+2, 2] YOLO output in 384x640 space
    out = np.zeros((1, 6, 2), dtype=np.float32)
    out[0, :4, 0] = [192.0, 320.0, 100.0, 40.0]
    out[0, 4, 0] = 0.92
    out[0, :4, 1] = [193.0, 320.0, 100.0, 40.0]
    out[0, 4, 1] = 0.55  # suppressed by NMS

    boxes, scores, clss = decode_and_nms(out, conf=0.25, iou=0.5)
    assert len(boxes) == 1

    label_map = {"0": "button", "1": "icon"}
    px_dets = rescale_to_device(boxes, scores, clss, label_map, lb)
    assert len(px_dets) == 1
    assert abs(px_dets[0]["x"] - 585) <= 2
    assert abs(px_dets[0]["y"] - 1266) <= 2

    # iOS @3x logical points: 1170/3=390, 2532/3=844 -> center (195, 422)
    pt_dets = rescale_to_device(boxes, scores, clss, label_map, lb, device_width=1170, device_height=2532, scale_factor=3.0)
    assert abs(pt_dets[0]["x"] - 195) <= 2
    assert abs(pt_dets[0]["y"] - 422) <= 2


def test_merge_serialize_and_wireframe_svg():
    dets = [
        {"class": "button", "bbox": {"x": 100, "y": 500, "width": 200, "height": 60}, "confidence": 0.94, "x": 200, "y": 530},
        {"class": "button", "bbox": {"x": 104, "y": 504, "width": 190, "height": 52}, "confidence": 0.71, "x": 199, "y": 530},
        {"class": "icon", "bbox": {"x": 112, "y": 515, "width": 24, "height": 24}, "confidence": 0.88, "x": 124, "y": 527},
    ]
    merged = merge_overlaps(dets)
    assert len(merged) == 2
    compact = to_compact_prompt_list(merged)
    assert compact[0] == "[0] icon @(124,527) 24x24 0.88"
    assert compact[1] == "[1] button @(200,530) 200x60 0.94"
    assert to_tap_only_list(merged)[0] == "[0] icon @(124,527)"
    svg = render_wireframe_svg(merged, 390, 844)
    assert "<svg" in svg and "button 0.94" in svg
