import collections

from PIL import Image

from figma_ui_trainer.config import Settings
from figma_ui_trainer.data import dataset_builder as db
from figma_ui_trainer.data.qa import check
from figma_ui_trainer.data.schema import Annotation, BBox, Sample


def test_assign_split_is_stable_and_group_level():
    a = [db.assign_split(f"g{i}", 0, 0.85, 0.10) for i in range(500)]
    assert a == [db.assign_split(f"g{i}", 0, 0.85, 0.10) for i in range(500)]
    frac = collections.Counter(a)
    assert 0.78 < frac["train"] / 500 < 0.92 and frac["val"] > 0 and frac["calibration"] > 0
    assert db.assign_split("x", 0, 0.85, 0.10) == db.assign_split("x", 0, 0.85, 0.10)


def _make_samples(tmp_path, n=40):
    imgs = tmp_path / "imgs"
    imgs.mkdir()
    out = []
    for i in range(n):
        p = imgs / f"{i}.jpg"
        Image.new("RGB", (200, 400), (i * 5 % 255, 100, 150)).save(p)
        anns = [
            Annotation(bbox=BBox(x=10, y=10, width=100, height=40), raw_label="button"),
            Annotation(bbox=BBox(x=10, y=10, width=100, height=40), raw_label="button"),  # dup
            Annotation(bbox=BBox(x=0, y=100, width=2, height=2), raw_label="text_label"),  # too small
            Annotation(bbox=BBox(x=20, y=200, width=80, height=30), raw_label="status"),    # dropped
            Annotation(bbox=BBox(x=20, y=300, width=80, height=30), raw_label="text_label"),
        ]
        out.append(
            Sample(
                image_path=p,
                width=200,
                height=400,
                annotations=anns,
                source="oss_dom",
                group_id=f"tpl_{i % 20}",
                sample_id=f"oss_dom_{i}",
                meta={"platform": "ios" if i % 2 else "android"},
            )
        )
    return out


def test_build_end_to_end_with_augmentation(tmp_path):
    s = Settings(
        data_raw_dir=tmp_path / "raw",
        data_interim_dir=tmp_path / "interim",
        data_processed_dir=tmp_path / "processed",
        seed=1,
    )
    s.data_interim_dir.mkdir()
    samples = _make_samples(tmp_path)
    (s.data_interim_dir / "oss_dom.jsonl").write_text("".join(x.model_dump_json() + "\n" for x in samples))

    import figma_ui_trainer.config as cfg
    import figma_ui_trainer.data.qa as qa

    cfg.get_settings.cache_clear()
    cfg.get_settings = lambda: s  # type: ignore[assignment]
    db.get_settings = lambda: s  # type: ignore[assignment]
    qa.get_settings = lambda: s  # type: ignore[assignment]

    r = db.build_dataset(["oss_dom"], settings=s, workers=1, augment=1)
    assert r["license"] == "Apache-2.0"
    assert r["samples_loaded"] > 40  # train samples augmented 1x
    assert r["groups"] == 20
    assert r["dropped_by_mapping_top"]["oss_dom"][0][0] == "status"

    lbl_files = list(s.data_processed_dir.glob("*/labels/*.txt"))
    assert lbl_files
    for f in lbl_files:
        lines = f.read_text().splitlines()
        assert len(lines) == 2
        for line in lines:
            c, *v = line.split()
            assert 0 <= int(c) < 13 and all(0 <= float(x) <= 1 for x in v)

    # groups never straddle splits
    group_splits = collections.defaultdict(set)
    for f in lbl_files:
        base_id = f.stem.split("__v")[0]
        idx = int(base_id.split("_")[-1])
        group_splits[samples[idx].group_id].add(f.parent.parent.name)
    assert all(len(v) == 1 for v in group_splits.values())

    crops = list((s.data_processed_dir / "crops").rglob("*.jpg"))
    assert crops and Image.open(crops[0]).size == (224, 224)
    assert (s.data_processed_dir / "dataset.yaml").exists()
    assert check()["n_errors"] == 0
