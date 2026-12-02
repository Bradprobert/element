import json
import random
import threading
import urllib.request
from collections import Counter
from types import SimpleNamespace

from figma_ui_trainer.config import Settings
from figma_ui_trainer.dashboard import server
from figma_ui_trainer.data.subsets import greedy_extend, pad_random
from figma_ui_trainer.models.fast_path.status import StatusWriter


def _index():
    idx = {}
    for i in range(400):
        c = Counter({"text_label": 5, "button": 2})
        if i % 100 == 0:
            c["tab"] = 2          # 4 images, 8 instances
        if i % 20 == 0:
            c["dropdown"] = 1     # 20 images
        idx[f"img{i}"] = c
    return idx


def test_greedy_covers_rare_classes_with_few_images_and_is_deterministic():
    idx = _index()
    a = greedy_extend(idx, [], 300, random.Random(0))
    assert a == greedy_extend(idx, [], 300, random.Random(0))
    cov = Counter()
    for s in a:
        cov.update(idx[s])
    assert cov["tab"] == 8 and cov["dropdown"] == 20       # all rare instances covered
    assert len(a) < 0.5 * len(idx)                          # common classes need far fewer than all images


def test_nested_subsets_and_padding():
    idx = _index()
    small = greedy_extend(idx, [], 50, random.Random(1))
    bigger = greedy_extend(idx, small, 500, random.Random(1))
    assert set(small) <= set(bigger)
    padded = pad_random(idx, bigger, 300, random.Random(1))
    assert set(bigger) <= set(padded) and len(set(padded)) == len(padded) == max(300, len(bigger))


class _FakeTrainer(SimpleNamespace):
    pass


def test_status_writer_atomic_and_resume(tmp_path):
    w = StatusWriter(tmp_path, "lc_4k", 3, 0, "mps")
    tr = _FakeTrainer(batch_size=16, train_loader=SimpleNamespace(__len__=lambda s: 0), start_epoch=0, epoch=0,
                      tloss={"box_loss": 1.5, "cls_loss": 2.0, "dfl_loss": 1.1}, metrics={})

    class L(list):
        dataset = list(range(160))
    tr.train_loader = L(range(10))
    w.on_train_start(tr)
    w.on_train_epoch_start(tr)
    for _ in range(3):
        w.on_train_batch_end(tr)
    w.write(True)
    st = json.loads((tmp_path / "status.json").read_text())
    assert st["state"] == "running" and st["batch"] == 3 and st["images_seen"] == 48 and st["loss"]["box_loss"] == 1.5
    assert not list(tmp_path.glob("*.tmp"))
    tr.metrics = {"metrics/mAP50(B)": 0.2, "metrics/mAP50-95(B)": 0.1, "metrics/precision(B)": 0.3, "metrics/recall(B)": 0.4}
    w.on_fit_epoch_end(tr)
    # resume at epoch index 1: epoch-1 record kept, anything later dropped
    w2 = StatusWriter(tmp_path, "lc_4k", 3, 0, "mps")
    tr.start_epoch = 1
    w2.on_train_start(tr)
    assert [h["epoch"] for h in w2.s["history"]] == [1]


def test_collect_state_marks_stalled_and_reads_final(tmp_path):
    s = Settings(artifacts_dir=tmp_path / "art", data_processed_dir=tmp_path / "proc")
    d = s.artifacts_dir / "runs" / "curve" / "4k"
    d.mkdir(parents=True)
    (d / "status.json").write_text(json.dumps({"state": "running", "pid": 999999, "updated": 0, "history": []}))
    (s.artifacts_dir / "runs" / "curve" / "10k").mkdir()
    (s.artifacts_dir / "runs" / "curve" / "10k" / "final_eval.json").write_text(json.dumps({"map50": 0.4, "per_class": {}}))
    st = server.collect_state(s)
    by = {r["size"]: r for r in st["runs"]}
    assert by["4k"]["status"]["state"] == "stalled"
    assert by["10k"]["final"]["map50"] == 0.4 and by["20k"]["status"]["state"] == "queued"


def test_server_binds_localhost_and_serves(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "get_settings", lambda: Settings(artifacts_dir=tmp_path / "a", data_processed_dir=tmp_path / "p"))
    srv = server.make_server(0)
    assert srv.server_address[0] == "127.0.0.1"
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        assert "training dashboard" in opener.open(base + "/").read().decode()
        data = json.loads(opener.open(base + "/api/state").read())
        assert [r["size"] for r in data["runs"]] == ["4k", "10k", "20k"]
        try:
            opener.open(base + "/../../etc/passwd")
            raise AssertionError("expected 404")
        except urllib.error.HTTPError as e:
            assert e.code == 404
    finally:
        srv.shutdown()
