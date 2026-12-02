"""Unit and mocked-integration tests for llm_bench (--mode estimate and --mode live)."""

from __future__ import annotations

import json

from PIL import Image
import pytest

from figma_ui_trainer.config import Settings
from figma_ui_trainer.eval import llm_bench


def _make_png(path, size=(120, 240)):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", size, (15, 23, 42)).save(path, format="PNG")
    return path


def test_estimate_mode_cli_and_function(tmp_path, monkeypatch):
    tokens_file = tmp_path / "tokens.json"
    tokens_file.write_text(
        json.dumps({"tokens": {"compact": {"p50": 180.0}, "tap_only": {"p50": 110.0}}})
    )
    out_file = tmp_path / "out" / "llm_bench.json"

    settings = Settings(
        data_raw_dir=tmp_path / "raw",
        data_processed_dir=tmp_path / "processed",
        artifacts_dir=tmp_path / "artifacts",
    )
    monkeypatch.setattr(llm_bench, "get_settings", lambda: settings)

    doc = llm_bench.main(
        ["--mode", "estimate", "--tokens-json", str(tokens_file), "--out", str(out_file)]
    )
    assert out_file.exists()
    loaded = json.loads(out_file.read_text())
    assert loaded["mode"] == "estimate"
    assert doc["local_runtime"]["compact_tokens_p50"] == 180.0
    assert doc["local_runtime"]["tap_only_tokens_p50"] == 110.0
    assert len(loaded["models"]) == len(llm_bench.LLM_BASELINES)
    assert all(m["pure_local_cost_per_1k_usd"] == 0.0 for m in loaded["models"])

    # Direct function call remains backwards-compatible
    comp = llm_bench.compute_comparison(compact_tokens_p50=215.0, local_coreml_ms=14.1)
    assert comp["mode"] == "estimate"
    assert comp["models"][0]["raw_cost_per_1k_usd"] > comp["models"][0]["hybrid_cost_per_1k_usd"]


def test_sample_benchmark_images_oss_dom_and_val_fallback(tmp_path):
    raw_dir = tmp_path / "raw"
    proc_dir = tmp_path / "processed"
    settings = Settings(
        data_raw_dir=raw_dir,
        data_processed_dir=proc_dir,
        artifacts_dir=tmp_path / "artifacts",
    )

    with pytest.raises(FileNotFoundError):
        llm_bench.sample_benchmark_images(settings, n=3)

    # Fallback to processed/val when oss_dom is empty
    val_imgs = [_make_png(proc_dir / "val" / "images" / f"v{i}.png") for i in range(4)]
    picked_val = llm_bench.sample_benchmark_images(settings, n=2)
    assert len(picked_val) == 2
    assert all(p in val_imgs for p in picked_val)

    # Prefer oss_dom when present
    oss_imgs = [_make_png(raw_dir / "oss_dom" / "batch_0" / f"s{i}.png") for i in range(6)]
    picked_oss = llm_bench.sample_benchmark_images(settings, n=3)
    assert len(picked_oss) == 3
    assert all(p in oss_imgs for p in picked_oss)


def test_live_mode_provider_adapters_and_cli(tmp_path, monkeypatch):
    raw_dir = tmp_path / "raw"
    for i in range(4):
        _make_png(raw_dir / "oss_dom" / "batch_0" / f"screen_{i}.png")

    settings = Settings(
        data_raw_dir=raw_dir,
        data_processed_dir=tmp_path / "processed",
        artifacts_dir=tmp_path / "artifacts",
    )
    monkeypatch.setattr(llm_bench, "get_settings", lambda: settings)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-ant-test")
    monkeypatch.setenv("OPENAI_API_KEY", "sk-openai-test")
    monkeypatch.setenv("GEMINI_API_KEY", "gemini-test")

    recorded_calls: list[dict] = []
    # Deterministic monotonic clock advancing 120ms, 150ms, 210ms per request
    tick = {"t": 0.0}
    durations_s = [0.120, 0.150, 0.210] * 3

    def fake_perf_counter():
        return tick["t"]

    class FakeResponse:
        def __init__(self, payload: dict):
            self._payload = payload

        def raise_for_status(self):
            return None

        def json(self):
            return self._payload

    def fake_post(url, headers=None, json=None, timeout=None):
        recorded_calls.append({"url": url, "headers": headers, "json": json, "timeout": timeout})
        idx = len(recorded_calls) - 1
        tick["t"] += durations_s[idx]

        if "api.anthropic.com" in url:
            assert headers["x-api-key"] == "sk-ant-test"
            assert json["messages"][0]["content"][1]["text"] == llm_bench.ELEMENT_LOCATION_PROMPT
            return FakeResponse({"usage": {"input_tokens": 1600, "output_tokens": 130}})
        if "api.openai.com" in url:
            assert headers["Authorization"] == "Bearer sk-openai-test"
            assert json["messages"][0]["content"][0]["text"] == llm_bench.ELEMENT_LOCATION_PROMPT
            return FakeResponse({"usage": {"prompt_tokens": 1150, "completion_tokens": 125}})
        if "generativelanguage.googleapis.com" in url:
            assert headers["x-goog-api-key"] == "gemini-test"
            assert json["contents"][0]["parts"][0]["text"] == llm_bench.ELEMENT_LOCATION_PROMPT
            return FakeResponse({"usageMetadata": {"promptTokenCount": 1310, "candidatesTokenCount": 115}})
        raise AssertionError(f"Unexpected URL: {url}")

    monkeypatch.setattr(llm_bench.requests, "post", fake_post)
    monkeypatch.setattr(llm_bench.time, "perf_counter", fake_perf_counter)

    out_file = tmp_path / "live_bench.json"
    doc = llm_bench.main(["--mode", "live", "--samples", "3", "--out", str(out_file)])

    assert len(recorded_calls) == 9  # 3 providers x 3 sampled images
    assert out_file.exists()
    assert doc["mode"] == "live"
    assert set(doc["live_results"]) == {"claude-sonnet-4", "gpt-4o", "gemini-2.5-flash"}

    sonnet_live = doc["live_results"]["claude-sonnet-4"]
    assert sonnet_live["samples"] == 3
    assert sonnet_live["input_tokens_p50"] == 1600.0
    assert sonnet_live["output_tokens_p50"] == 130.0
    assert sonnet_live["latency_p50_ms"] == 150.0
    assert sonnet_live["latency_p95_ms"] == 204.0

    sonnet_row = next(m for m in doc["models"] if m["id"] == "claude-sonnet-4")
    assert sonnet_row["measured"] is True
    assert sonnet_row["latency_p50_ms"] == 150.0
    assert sonnet_row["latency_p95_ms"] == 204.0
    assert sonnet_row["measured_input_tokens_p50"] == 1600.0
    assert sonnet_row["measured_output_tokens_p50"] == 130.0

    # Unmeasured baseline remains present with estimate values
    haiku_row = next(m for m in doc["models"] if m["id"] == "claude-haiku-3.5")
    assert "measured" not in haiku_row


def test_live_mode_without_api_keys_falls_back_offline(tmp_path, monkeypatch):
    settings = Settings(
        data_raw_dir=tmp_path / "raw",
        data_processed_dir=tmp_path / "processed",
        artifacts_dir=tmp_path / "artifacts",
    )
    monkeypatch.setattr(llm_bench, "get_settings", lambda: settings)
    for env_var in ("ANTHROPIC_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY"):
        monkeypatch.delenv(env_var, raising=False)
    monkeypatch.setattr(
        llm_bench.requests,
        "post",
        lambda *args, **kwargs: (_ for _ in ()).throw(AssertionError("Network call must not occur")),
    )

    out_file = tmp_path / "fallback.json"
    doc = llm_bench.main(["--mode", "live", "--out", str(out_file)])
    assert doc["mode"] == "live"
    assert "live_results" not in doc
    assert out_file.exists()
