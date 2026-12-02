import json

import pytest
from PIL import Image

from figma_ui_trainer.config import Settings
from figma_ui_trainer.data.sources.figma_source import FigmaPluginSource, FigmaRestSource, parse_frame
from figma_ui_trainer.data.sources.oss_dom_source import OpenSourceDomSource
from figma_ui_trainer.labels import LabelMapper, load_labels, load_mapper


def test_labels_unique_and_ordered():
    labels = load_labels()
    assert len(labels) == 13 and labels[0] == "button" and labels[12] == "spinner"


@pytest.mark.parametrize("raw,expected", [
    ("button", "button"), ("textbox", "text_input"), ("switch", "toggle"),
    ("combobox", "dropdown"), ("progressbar", "spinner"), ("status", None),
])
def test_oss_dom_mapping(raw, expected):
    assert load_mapper("oss_dom").map(raw) == (expected, True)


def test_oss_dom_unmapped_is_reported_not_defaulted():
    assert load_mapper("oss_dom").map("unknown_widget") == (None, False)


@pytest.mark.parametrize("name,expected", [
    ("[LD 3.5] Radio", "radio"), ("Checkbox", "checkbox"), ("primaryButton", "button"),
    ("Button with icon", "button"), ("Icon/Plus", "icon"), ("Text Field", "text_input"),
    ("Status Bar", None), ("Frame 47", None),
    ("Loading Spinner", "spinner"), ("Activity Indicator", "spinner"), ("Select", "dropdown"),
    ("Segmented Control/Tab", "tab"), ("Cupertino Switch", "toggle"),
])
def test_figma_name_mapping(name, expected):
    cls, recognized = load_mapper("figma").map(name)
    assert cls == expected
    assert recognized == (expected is not None or name == "Status Bar")


def test_mapper_rejects_unknown_target(tmp_path):
    p = tmp_path / "m.yaml"
    p.write_text("exact:\n  X: not_a_class\n")
    with pytest.raises(ValueError):
        LabelMapper(p)


def _node(type_, name, x, y, w, h, **kw):
    return {"type": type_, "name": name, "absoluteBoundingBox": {"x": x, "y": y, "width": w, "height": h}, **kw}


def _frame(children):
    return _node("FRAME", "Screen", 100, 50, 100, 200, children=children)


def test_parse_frame_scale_origin_and_plugin_tag():
    doc = _frame([
        _node("INSTANCE", "Button", 110, 60, 50, 20),
        _node("FRAME", "GenericWrapper", 110, 90, 60, 24, sharedPluginData={"element": {"class": "dropdown"}}),
    ])
    anns = parse_frame(doc, 200, 400)  # 2x render
    assert len(anns) == 2
    assert (anns[0].bbox.x, anns[0].bbox.y, anns[0].bbox.width, anns[0].bbox.height) == (20, 20, 100, 40)
    assert anns[0].raw_label == "INSTANCE|Button"
    assert anns[1].raw_label == "PLUGIN|dropdown"


def test_parse_frame_component_set_enrichment():
    doc = _frame([_node("INSTANCE", "Item 1", 110, 60, 40, 20, componentId="c1")])
    comps = {"c1": {"name": "Selected=True", "componentSetId": "cs1"}}
    sets = {"cs1": {"name": "M3 Segmented Tab"}}
    anns = parse_frame(doc, 200, 400, components=comps, component_sets=sets)
    assert len(anns) == 1
    assert "M3 Segmented Tab" in anns[0].raw_label
    assert FigmaRestSource().map_label(anns[0].raw_label) == ("tab", True)


def test_parse_frame_geometry_mismatch_returns_none():
    assert parse_frame(_frame([]), 200, 900) is None


def test_parse_frame_skips_invisible_statusbar_and_clips():
    doc = _frame([
        _node("TEXT", "hidden", 110, 60, 20, 10, visible=False),
        _node("INSTANCE", "Status Bar", 100, 50, 100, 20,
              children=[_node("TEXT", "9:41", 105, 55, 20, 10)]),
        _node("FRAME", "clipper", 100, 100, 50, 50, clipsContent=True, children=[
            _node("INSTANCE", "Button", 120, 120, 50, 20),   # 60% visible -> kept, clipped
            _node("INSTANCE", "Card", 160, 160, 30, 30),       # fully outside clipper -> dropped
        ]),
    ])
    labels = {a.raw_label: a.bbox for a in parse_frame(doc, 200, 400)}
    assert "TEXT|hidden" not in labels and "TEXT|9:41" not in labels
    assert "INSTANCE|Card" not in labels
    btn = labels["INSTANCE|Button"]
    assert btn.x2 <= (150 - 100) * 2 + 1e-6


def test_parse_frame_drops_full_frame_background():
    doc = _frame([_node("RECTANGLE", "bg", 100, 50, 100, 200)])
    assert parse_frame(doc, 200, 400) == []


def test_figma_plugin_source_reads_bundle(tmp_path):
    bundle = tmp_path / "figma_plugin" / "ios_kit"
    bundle.mkdir(parents=True)
    Image.new("RGB", (780, 1688), (20, 24, 38)).save(bundle / "screen_1.png")
    tree = _node("FRAME", "iOS Login", 0, 0, 390, 844, children=[
        _node("FRAME", "Primary CTA", 24, 700, 342, 48, sharedPluginData={"element": {"class": "button"}}),
    ])
    (bundle / "screen_1.json").write_text(json.dumps(tree))
    (bundle / "manifest.json").write_text(json.dumps({
        "kit_id": "ios18", "file_key": "fk_ios18", "platform": "ios", "license": "Apache-2.0",
        "frames": [{"image": "screen_1.png", "tree": "screen_1.json", "platform": "ios"}],
    }))
    src = FigmaPluginSource(Settings(data_raw_dir=tmp_path))
    samples = list(src.iter_samples())
    assert len(samples) == 1
    assert samples[0].group_id == "fk_ios18"
    assert samples[0].meta["platform"] == "ios"
    assert src.map_label(samples[0].annotations[0].raw_label) == ("button", True)


def test_oss_dom_source_reads_jsonl_and_clips(tmp_path):
    batch = tmp_path / "oss_dom" / "batch_001"
    batch.mkdir(parents=True)
    Image.new("RGB", (780, 1688), (12, 16, 28)).save(batch / "s1.png")
    rec = {
        "sample_id": "dom_ios_001",
        "group_id": "cupertino_auth_light",
        "image_path": "s1.png",
        "width": 780,
        "height": 1688,
        "platform": "ios",
        "library": "cupertino-ios",
        "theme": "light",
        "elements": [
            {"bbox": [40, 200, 700, 96], "raw_label": "text_input"},
            {"bbox": [-10, 400, 120, 60], "raw_label": "toggle"},
        ],
    }
    (batch / "samples.jsonl").write_text(json.dumps(rec) + "\n")
    src = OpenSourceDomSource(Settings(data_raw_dir=tmp_path))
    samples = list(src.iter_samples())
    assert len(samples) == 1
    assert samples[0].meta["platform"] == "ios"
    assert samples[0].annotations[1].bbox.x == 0.0
    assert src.map_label(samples[0].annotations[1].raw_label) == ("toggle", True)


def test_figma_rest_source_uses_local_cache(tmp_path):
    rest = tmp_path / "figma_rest"
    (rest / "files").mkdir(parents=True)
    (rest / "images").mkdir(parents=True)
    file_key = "demo_kit"
    Image.new("RGB", (780, 1688), (15, 20, 35)).save(rest / "images" / f"{file_key}_1-2.png")
    frame = {
        "id": "1:2", "type": "FRAME", "name": "Checkout",
        "absoluteBoundingBox": {"x": 0, "y": 0, "width": 390, "height": 844},
        "children": [_node("INSTANCE", "M3 Filled Button", 20, 720, 350, 48)],
    }
    file_doc = {"document": {"type": "DOCUMENT", "children": [{"type": "CANVAS", "children": [frame]}]}}
    (rest / "files" / f"{file_key}.json").write_text(json.dumps(file_doc))
    src = FigmaRestSource(
        Settings(data_raw_dir=tmp_path),
        kits=[{"id": "m3", "file_key": file_key, "platform": "android", "license": "Apache-2.0", "enabled": True}],
    )
    samples = list(src.iter_samples())
    assert len(samples) == 1
    assert samples[0].sample_id == f"figma_rest_{file_key}_1-2"
    assert src.map_label(samples[0].annotations[0].raw_label) == ("button", True)
