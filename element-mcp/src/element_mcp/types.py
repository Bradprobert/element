"""Typed contracts matching root ARCHITECTURE.md & manifest.schema.json."""

from __future__ import annotations

from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    x: int
    y: int
    width: int
    height: int


class UIElement(BaseModel):
    class_name: str = Field(alias="class")
    bbox: BoundingBox
    confidence: float
    x: int
    y: int

    model_config = {"populate_by_name": True}


class LatencyPercentiles(BaseModel):
    p50: float
    p95: float
    p99: float


class ModelManifest(BaseModel):
    modelVersion: str
    inputShape: tuple[int, int]
    letterbox: dict[str, float]
    labelMap: dict[str, str]
    quantization: str
    executionProvidersTested: list[str]
    latencyMs: dict[str, LatencyPercentiles]
    sha256: str | None = None
    license: str | None = None
    trainingSources: list[str] | None = None
