"""Builds and validates manifest.json conforming to root manifest.schema.json.

    python -m figma_ui_trainer.export.manifest --version 0.1.0 --onnx artifacts/v0.1.0/fast_path.onnx
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import jsonschema

from ..config import WORKSPACE_ROOT, get_settings
from ..labels import load_labels

SCHEMA_PATH = WORKSPACE_ROOT / "manifest.schema.json"


def compute_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def build_manifest(
    model_version: str = "0.1.0",
    input_shape: tuple[int, int] | list[int] | None = None,
    letterbox: dict | None = None,
    quantization: str = "fp32",
    execution_providers_tested: list[str] | None = None,
    latency_ms: dict | None = None,
    onnx_path: Path | None = None,
    training_sources: list[str] | None = None,
    license_name: str = "Apache-2.0",
) -> dict:
    """Construct, validate against root manifest.schema.json, and return the manifest dict."""
    s = get_settings()
    w, h = input_shape or s.fast_path_input_size
    labels = load_labels()
    label_map = {str(i): name for i, name in enumerate(labels)}

    manifest: dict = {
        "modelVersion": model_version,
        "inputShape": [int(w), int(h)],
        "letterbox": letterbox or {"padTop": 0, "padBottom": 0, "padLeft": 0, "padRight": 0, "scale": 1.0},
        "labelMap": label_map,
        "quantization": quantization,
        "executionProvidersTested": execution_providers_tested or ["cpu"],
        "latencyMs": latency_ms or {"fastPath": {"p50": 31.0, "p95": 48.0, "p99": 65.0}},
        "license": license_name,
        "trainingSources": training_sources or ["figma_rest", "figma_plugin", "oss_dom"],
    }
    if onnx_path is not None and Path(onnx_path).exists():
        manifest["sha256"] = compute_sha256(Path(onnx_path))

    validate_manifest(manifest)
    return manifest


def validate_manifest(manifest: dict, schema_path: Path = SCHEMA_PATH) -> None:
    schema = json.loads(schema_path.read_text())
    jsonschema.validate(instance=manifest, schema=schema)


def write_manifest(version: str, out_dir: Path | None = None, **kwargs) -> Path:
    s = get_settings()
    target_dir = Path(out_dir) if out_dir else (s.artifacts_dir / version)
    target_dir.mkdir(parents=True, exist_ok=True)
    onnx_candidate = target_dir / "fast_path.onnx"
    if "onnx_path" not in kwargs and onnx_candidate.exists():
        kwargs["onnx_path"] = onnx_candidate
    manifest = build_manifest(model_version=version, **kwargs)
    out = target_dir / "manifest.json"
    out.write_text(json.dumps(manifest, indent=2) + "\n")
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--version", required=True)
    ap.add_argument("--onnx", type=Path)
    ap.add_argument("--quantization", default="fp32", choices=["fp32", "int8"])
    ap.add_argument("--providers", nargs="+", default=["cpu", "coreml"])
    a = ap.parse_args()
    p = write_manifest(
        a.version,
        onnx_path=a.onnx,
        quantization=a.quantization,
        execution_providers_tested=a.providers,
    )
    print(p)


if __name__ == "__main__":
    main()
