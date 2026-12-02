import json

import pytest
from jsonschema import ValidationError

from figma_ui_trainer.export.manifest import SCHEMA_PATH, build_manifest, validate_manifest


def test_build_manifest_validates_against_root_schema(tmp_path):
    dummy_onnx = tmp_path / "fast_path.onnx"
    dummy_onnx.write_bytes(b"onnx-placeholder-bytes")
    m = build_manifest(
        model_version="0.1.0",
        input_shape=(384, 640),
        quantization="int8",
        execution_providers_tested=["cpu", "coreml"],
        onnx_path=dummy_onnx,
        training_sources=["oss_dom", "figma_plugin"],
    )
    assert m["inputShape"] == [384, 640]
    assert m["license"] == "Apache-2.0"
    assert len(m["sha256"]) == 64
    assert m["labelMap"]["0"] == "button" and m["labelMap"]["12"] == "spinner"
    validate_manifest(m, SCHEMA_PATH)


def test_manifest_rejects_unknown_fields():
    m = build_manifest(model_version="0.1.0")
    m["unexpectedKey"] = True
    with pytest.raises(ValidationError):
        validate_manifest(m, SCHEMA_PATH)
