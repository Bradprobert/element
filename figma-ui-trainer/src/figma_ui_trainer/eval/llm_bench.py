"""Head-to-head cost, token, and latency benchmark: element-mcp vs Multimodal LLMs.

    python -m figma_ui_trainer.eval.llm_bench --mode estimate
    python -m figma_ui_trainer.eval.llm_bench --mode live --samples 5
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import time
from collections.abc import Callable, Mapping
from pathlib import Path

import numpy as np
import requests

from ..config import Settings, get_settings

IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")

ELEMENT_LOCATION_PROMPT = (
    "Locate all interactive UI elements (button, text_input, checkbox, radio, toggle, "
    "icon, text_label, image, tab, list_item, card, dropdown, spinner) in this mobile "
    "screenshot. Return a JSON array of objects with keys: class, x, y, width, height."
)

# Published multimodal LLM pricing ($ per 1M input/output tokens) & typical vision call latencies
LLM_BASELINES = [
    {
        "id": "claude-sonnet-4",
        "name": "Claude Sonnet 4",
        "provider": "Anthropic",
        "input_per_1m_usd": 3.00,
        "output_per_1m_usd": 15.00,
        "image_tokens_per_screen": 1545,
        "prompt_tokens": 180,
        "output_tokens": 140,
        "latency_p50_ms": 2150,
    },
    {
        "id": "claude-haiku-3.5",
        "name": "Claude 3.5 Haiku",
        "provider": "Anthropic",
        "input_per_1m_usd": 0.80,
        "output_per_1m_usd": 4.00,
        "image_tokens_per_screen": 1545,
        "prompt_tokens": 180,
        "output_tokens": 140,
        "latency_p50_ms": 1150,
    },
    {
        "id": "gpt-4o",
        "name": "GPT-4o",
        "provider": "OpenAI",
        "input_per_1m_usd": 2.50,
        "output_per_1m_usd": 10.00,
        "image_tokens_per_screen": 1105,
        "prompt_tokens": 180,
        "output_tokens": 140,
        "latency_p50_ms": 1850,
    },
    {
        "id": "gpt-4o-mini",
        "name": "GPT-4o mini",
        "provider": "OpenAI",
        "input_per_1m_usd": 0.15,
        "output_per_1m_usd": 0.60,
        "image_tokens_per_screen": 1105,
        "prompt_tokens": 180,
        "output_tokens": 140,
        "latency_p50_ms": 980,
    },
    {
        "id": "gemini-2.5-pro",
        "name": "Gemini 2.5 Pro",
        "provider": "Google",
        "input_per_1m_usd": 1.25,
        "output_per_1m_usd": 10.00,
        "image_tokens_per_screen": 1290,
        "prompt_tokens": 180,
        "output_tokens": 140,
        "latency_p50_ms": 1950,
    },
    {
        "id": "gemini-2.5-flash",
        "name": "Gemini 2.5 Flash",
        "provider": "Google",
        "input_per_1m_usd": 0.15,
        "output_per_1m_usd": 0.60,
        "image_tokens_per_screen": 1290,
        "prompt_tokens": 180,
        "output_tokens": 140,
        "latency_p50_ms": 790,
    },
]


def _encode_image(image_path: Path) -> tuple[str, str]:
    suffix = image_path.suffix.lower()
    media_map = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
    media_type = media_map.get(suffix, "image/png")
    b64 = base64.b64encode(image_path.read_bytes()).decode("ascii")
    return b64, media_type


def _timed_post(url: str, headers: dict[str, str], payload: dict, timeout: float) -> tuple[dict, float]:
    t0 = time.perf_counter()
    resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
    latency_ms = (time.perf_counter() - t0) * 1000.0
    resp.raise_for_status()
    return resp.json(), latency_ms


def call_anthropic(
    image_path: Path,
    api_key: str,
    model: str = "claude-sonnet-4-20250514",
    timeout: float = 60.0,
) -> dict:
    """Send a mobile screenshot + structured element-location prompt to Anthropic Messages API."""
    b64, media_type = _encode_image(image_path)
    data, latency_ms = _timed_post(
        "https://api.anthropic.com/v1/messages",
        headers={
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
        payload={
            "model": model,
            "max_tokens": 1024,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "image", "source": {"type": "base64", "media_type": media_type, "data": b64}},
                        {"type": "text", "text": ELEMENT_LOCATION_PROMPT},
                    ],
                }
            ],
        },
        timeout=timeout,
    )
    usage = data.get("usage") or {}
    return {
        "input_tokens": int(usage.get("input_tokens", 0)),
        "output_tokens": int(usage.get("output_tokens", 0)),
        "latency_ms": latency_ms,
    }


def call_openai(
    image_path: Path,
    api_key: str,
    model: str = "gpt-4o",
    timeout: float = 60.0,
) -> dict:
    """Send a mobile screenshot + structured element-location prompt to OpenAI Chat Completions API."""
    b64, media_type = _encode_image(image_path)
    data, latency_ms = _timed_post(
        "https://api.openai.com/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        payload={
            "model": model,
            "max_tokens": 1024,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": ELEMENT_LOCATION_PROMPT},
                        {"type": "image_url", "image_url": {"url": f"data:{media_type};base64,{b64}"}},
                    ],
                }
            ],
        },
        timeout=timeout,
    )
    usage = data.get("usage") or {}
    in_tok = usage.get("prompt_tokens", usage.get("input_tokens", 0))
    out_tok = usage.get("completion_tokens", usage.get("output_tokens", 0))
    return {
        "input_tokens": int(in_tok),
        "output_tokens": int(out_tok),
        "latency_ms": latency_ms,
    }


def call_gemini(
    image_path: Path,
    api_key: str,
    model: str = "gemini-2.5-flash",
    timeout: float = 60.0,
) -> dict:
    """Send a mobile screenshot + structured element-location prompt to Gemini generateContent API."""
    b64, media_type = _encode_image(image_path)
    data, latency_ms = _timed_post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        payload={
            "contents": [
                {
                    "parts": [
                        {"text": ELEMENT_LOCATION_PROMPT},
                        {"inline_data": {"mime_type": media_type, "data": b64}},
                    ]
                }
            ]
        },
        timeout=timeout,
    )
    usage = data.get("usageMetadata") or {}
    return {
        "input_tokens": int(usage.get("promptTokenCount", 0)),
        "output_tokens": int(usage.get("candidatesTokenCount", 0)),
        "latency_ms": latency_ms,
    }


LIVE_PROVIDER_SPECS: list[tuple[str, str, str, Callable[..., dict]]] = [
    ("ANTHROPIC_API_KEY", "claude-sonnet-4", "claude-sonnet-4-20250514", call_anthropic),
    ("OPENAI_API_KEY", "gpt-4o", "gpt-4o", call_openai),
    ("GEMINI_API_KEY", "gemini-2.5-flash", "gemini-2.5-flash", call_gemini),
]


def sample_benchmark_images(settings: Settings, n: int = 5) -> list[Path]:
    """Sample up to `n` screenshot paths deterministically from `oss_dom` or `processed/val`."""
    if n <= 0:
        return []
    candidates: list[Path] = []
    for root in (settings.oss_dom_dir, settings.data_processed_dir / "val"):
        if root.exists():
            found = sorted(
                p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTS
            )
            if found:
                candidates = found
                break
    if not candidates:
        raise FileNotFoundError(
            f"No benchmark images found under {settings.oss_dom_dir} or {settings.data_processed_dir / 'val'}"
        )
    if len(candidates) <= n:
        return candidates
    return [candidates[(i * len(candidates)) // n] for i in range(n)]


def run_live_benchmark(
    images: list[Path],
    env: Mapping[str, str] | None = None,
    timeout: float = 60.0,
) -> dict[str, dict]:
    """Run configured multimodal LLM API calls over `images` and summarize latency/tokens."""
    if not images:
        raise ValueError("Provide at least one image for live benchmarking")
    environ = os.environ if env is None else env
    results: dict[str, dict] = {}
    for env_var, baseline_id, api_model, adapter in LIVE_PROVIDER_SPECS:
        api_key = environ.get(env_var, "").strip()
        if not api_key:
            continue
        calls = [adapter(img, api_key=api_key, model=api_model, timeout=timeout) for img in images]
        latencies = np.asarray([c["latency_ms"] for c in calls], dtype=float)
        in_toks = np.asarray([c["input_tokens"] for c in calls], dtype=float)
        out_toks = np.asarray([c["output_tokens"] for c in calls], dtype=float)
        results[baseline_id] = {
            "api_model": api_model,
            "samples": len(calls),
            "latency_p50_ms": round(float(np.percentile(latencies, 50)), 2),
            "latency_p95_ms": round(float(np.percentile(latencies, 95)), 2),
            "input_tokens_p50": round(float(np.percentile(in_toks, 50)), 1),
            "output_tokens_p50": round(float(np.percentile(out_toks, 50)), 1),
            "input_tokens_mean": round(float(in_toks.mean()), 1),
            "output_tokens_mean": round(float(out_toks.mean()), 1),
        }
    return results


def compute_comparison(
    compact_tokens_p50: float = 215.0,
    tap_only_tokens_p50: float = 138.0,
    local_coreml_ms: float = 14.1,
    local_cpu_int8_ms: float = 24.5,
    mode: str = "estimate",
    live_measurements: dict[str, dict] | None = None,
) -> dict:
    """Compute per-1k screen cost, token reduction, and speedup vs vision LLM calls."""
    live_map = live_measurements or {}
    rows = []
    for m in LLM_BASELINES:
        live = live_map.get(m["id"])
        if live:
            raw_in = float(live["input_tokens_p50"])
            raw_out = float(live["output_tokens_p50"])
            latency_p50 = float(live["latency_p50_ms"])
            image_tokens = max(1.0, raw_in - m["prompt_tokens"]) if raw_in > m["prompt_tokens"] else max(1.0, raw_in)
        else:
            raw_in = float(m["image_tokens_per_screen"] + m["prompt_tokens"])
            raw_out = float(m["output_tokens"])
            latency_p50 = float(m["latency_p50_ms"])
            image_tokens = float(m["image_tokens_per_screen"])

        raw_cost_1k = (raw_in * m["input_per_1m_usd"] + raw_out * m["output_per_1m_usd"]) / 1000.0
        # Hybrid: element-mcp extracts compact list locally -> tiny text-only LLM step
        hybrid_in = compact_tokens_p50 + m["prompt_tokens"]
        hybrid_cost_1k = (hybrid_in * m["input_per_1m_usd"] + raw_out * m["output_per_1m_usd"]) / 1000.0
        row = {
            **m,
            "latency_p50_ms": latency_p50,
            "raw_cost_per_1k_usd": round(raw_cost_1k, 4),
            "hybrid_cost_per_1k_usd": round(hybrid_cost_1k, 4),
            "pure_local_cost_per_1k_usd": 0.0,
            "token_reduction_pct": round(100.0 * (1.0 - compact_tokens_p50 / image_tokens), 1),
            "speedup_vs_coreml": round(latency_p50 / local_coreml_ms, 1),
            "speedup_vs_cpu_int8": round(latency_p50 / local_cpu_int8_ms, 1),
        }
        if live:
            row["measured"] = True
            row["latency_p95_ms"] = live["latency_p95_ms"]
            row["measured_input_tokens_p50"] = live["input_tokens_p50"]
            row["measured_output_tokens_p50"] = live["output_tokens_p50"]
            row["samples"] = live["samples"]
        rows.append(row)

    doc = {
        "generated_at": time.time(),
        "mode": mode,
        "local_runtime": {
            "model": "YOLOv8n (384x640 INT8/FP32)",
            "coreml_p50_ms": local_coreml_ms,
            "cpu_int8_p50_ms": local_cpu_int8_ms,
            "compact_tokens_p50": compact_tokens_p50,
            "tap_only_tokens_p50": tap_only_tokens_p50,
            "cost_per_1k_usd": 0.0,
        },
        "models": rows,
        "caveat": (
            "Local CV locates UI geometry and 13 widget classes with zero image tokens; "
            "it does not read arbitrary text copy inside screens. Pair with local OCR or OS accessibility tree when copy matters."
        ),
    }
    if live_map:
        doc["live_results"] = live_map
    return doc


def main(argv: list[str] | None = None) -> dict:
    ap = argparse.ArgumentParser(description="Benchmark element-mcp vs multimodal LLMs.")
    ap.add_argument("--mode", choices=["estimate", "live"], default="estimate")
    ap.add_argument("--samples", type=int, default=5, help="Number of screenshots to sample in --mode live")
    ap.add_argument("--tokens-json", type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--timeout", type=float, default=60.0)
    a = ap.parse_args(argv)

    s = get_settings()
    compact_p50, tap_p50 = 215.0, 138.0
    tok_path = a.tokens_json or (s.artifacts_dir / "benchmarks" / "tokens.json")
    if tok_path.exists():
        tok = json.loads(tok_path.read_text())
        compact_p50 = float(tok["tokens"]["compact"]["p50"])
        tap_p50 = float(tok["tokens"]["tap_only"]["p50"])

    live_measurements: dict[str, dict] | None = None
    if a.mode == "live":
        has_keys = any(os.environ.get(spec[0], "").strip() for spec in LIVE_PROVIDER_SPECS)
        if has_keys:
            images = sample_benchmark_images(s, n=a.samples)
            live_measurements = run_live_benchmark(images, timeout=a.timeout)
        else:
            print("No API keys found (ANTHROPIC_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY); using estimate baselines.")

    doc = compute_comparison(
        compact_tokens_p50=compact_p50,
        tap_only_tokens_p50=tap_p50,
        mode=a.mode,
        live_measurements=live_measurements,
    )
    out = a.out or (s.artifacts_dir / "benchmarks" / "llm_bench.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(doc, indent=2))
    print(f"Wrote LLM comparison ({a.mode}) -> {out}")
    return doc


if __name__ == "__main__":
    main()
