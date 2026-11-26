"""Builds manifest.json conforming to the root manifest.schema.json.

TODO: assemble modelVersion, inputShape, letterbox, labelMap, quantization,
executionProvidersTested, latencyMs, then validate against
../../../manifest.schema.json before writing into artifacts/<version>/.
"""


def build_manifest(**kwargs) -> dict:
    """TODO: construct and return the manifest dict."""
    raise NotImplementedError("TODO: implement build_manifest")


def write_manifest(version: str) -> None:
    """TODO: write artifacts/<version>/manifest.json."""
    raise NotImplementedError("TODO: implement write_manifest")
