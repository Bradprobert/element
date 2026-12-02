import json

import numpy as np

from figma_ui_trainer.config import Settings
from figma_ui_trainer.dashboard import server
from figma_ui_trainer.eval.latency_bench import nms_xyxy, pctiles, postprocess


def test_pctiles_ordering():
    p = pctiles(list(range(1, 101)))
    assert p["min"] == 1 and p["p50"] <= p["p95"] <= p["p99"] and p["n"] == 100


def test_nms_removes_overlaps_keeps_best():
    boxes = np.array([[0, 0, 10, 10], [1, 1, 11, 11], [50, 50, 60, 60]], dtype=float)
    scores = np.array([0.9, 0.8, 0.7])
    assert nms_xyxy(boxes, scores, iou=0.5) == [0, 2]


def test_postprocess_decodes_xywh_and_is_class_aware():
    nc, n = 3, 4
    out = np.zeros((1, 4 + nc, n), dtype=np.float32)
    out[0, :4, 0] = [20, 20, 10, 10]; out[0, 4 + 0, 0] = 0.9   # class 0
    out[0, :4, 1] = [21, 21, 10, 10]; out[0, 4 + 1, 1] = 0.8   # overlapping, different class -> kept
    out[0, :4, 2] = [21, 21, 10, 10]; out[0, 4 + 0, 2] = 0.5   # overlapping, same class -> suppressed
    boxes, scores, cls = postprocess(out, conf=0.25, iou=0.5)
    assert sorted(cls.tolist()) == [0, 1] and np.allclose(boxes[cls == 0][0], [15, 15, 25, 25])


def test_dashboard_state_includes_benchmarks(tmp_path):
    s = Settings(artifacts_dir=tmp_path / "a", data_processed_dir=tmp_path / "p")
    (s.artifacts_dir / "benchmarks").mkdir(parents=True)
    (s.artifacts_dir / "benchmarks" / "latency.json").write_text(json.dumps({"results": []}))
    st = server.collect_state(s)
    assert st["benchmarks"]["latest"] == {"results": []}
    assert st["benchmarks"]["reference"]["targets"]["contract_e2e_ms"] == 50  # tracked reference file


def test_token_bench_formats_and_baseline():
    import numpy as np

    from figma_ui_trainer.eval import token_bench as tb

    names = ("button", "icon")
    # letterboxed 640x384 canvas, scale .5, pad (0, 32): box (100,100)-(200,160) -> orig (200,136)-(400,256)
    dets = tb.elements(np.array([[100.0, 100.0, 200.0, 160.0]]), np.array([0.917]), np.array([1]), names,
                       0.5, 0, 32, 1280, 640)
    assert dets == [{"class": "icon", "bbox": {"x": 200, "y": 136, "width": 200, "height": 120},
                     "confidence": 0.92, "x": 300, "y": 196}]
    assert tb.compact_list(dets) == ["[0] icon @(300,196) 200x120 0.92"]
    out = tb.serialise(dets)
    assert set(out) == set(tb.FORMATS) and len(out["compact"]) < len(out["json_min"]) < len(out["json_pretty"])
    assert tb.compact_list([{"class": "a", "bbox": {"width": 1, "height": 1}, "confidence": 1, "x": 5, "y": 9},
                            {"class": "b", "bbox": {"width": 1, "height": 1}, "confidence": 1, "x": 5, "y": 2}])[0].startswith("[0] b")
    it = tb.image_tokens(1080, 2400)
    assert it["native"] == 3456 and it["resized"] <= 1600 and max(it["resized_px"]) <= 1568
    assert tb.image_tokens(200, 200) == {"native": 54, "resized": 54, "resized_px": [200, 200]}


def test_dashboard_state_has_tokens():
    from figma_ui_trainer.dashboard.server import collect_state

    assert "tokens" in collect_state()["benchmarks"]


def _el(c, x, y, w, h, conf):
    return {"class": c, "bbox": {"x": x, "y": y, "width": w, "height": h}, "confidence": conf,
            "x": x + w // 2, "y": y + h // 2}


def test_merge_overlaps():
    from figma_ui_trainer.eval.merge import merge_overlaps

    big, inner = _el("button", 100, 100, 200, 80, .9), _el("button", 110, 105, 150, 60, .6)
    dup_cls = _el("card", 102, 101, 198, 80, .5)             # IoU ~.97 with big, different class -> merged
    icon = _el("icon", 120, 120, 20, 20, .8)                 # nested legit, other class -> kept
    far = _el("button", 500, 100, 100, 50, .7)
    out = merge_overlaps([inner, far, big, icon, dup_cls])
    assert sorted((e["class"], e["confidence"]) for e in out) == [("button", .7), ("button", .9), ("icon", .8)]
    merged = next(e for e in out if e["confidence"] == .9)
    assert merged["bbox"] == {"x": 100, "y": 100, "width": 200, "height": 81} and (merged["x"], merged["y"]) == (200, 141)
    assert len(merge_overlaps([big, _el("icon", 100, 100, 200, 80, .4)])) == 1  # IoU 1.0 cross-class
    assert len(merge_overlaps([_el("text_label", 0, 0, 100, 20, .9), _el("button", 0, 30, 100, 20, .8)])) == 2
