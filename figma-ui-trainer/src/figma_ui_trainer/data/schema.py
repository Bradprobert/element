"""Canonical pydantic data models shared by all DataSources."""

from __future__ import annotations

from pathlib import Path

from pydantic import BaseModel, Field, model_validator


class BBox(BaseModel):
    """Axis-aligned box in absolute pixels of the sample's image (top-left origin)."""

    x: float
    y: float
    width: float
    height: float

    @property
    def x2(self) -> float:
        return self.x + self.width

    @property
    def y2(self) -> float:
        return self.y + self.height

    def clipped(self, img_w: float, img_h: float) -> "BBox | None":
        x1, y1 = max(0.0, self.x), max(0.0, self.y)
        x2, y2 = min(float(img_w), self.x2), min(float(img_h), self.y2)
        if x2 - x1 <= 0 or y2 - y1 <= 0:
            return None
        return BBox(x=x1, y=y1, width=x2 - x1, height=y2 - y1)

    def scaled(self, sx: float, sy: float) -> "BBox":
        return BBox(x=self.x * sx, y=self.y * sy, width=self.width * sx, height=self.height * sy)


class Annotation(BaseModel):
    bbox: BBox
    raw_label: str  # label exactly as the source provided it
    class_name: str | None = None  # taxonomy class after mapping; None => unmapped/dropped
    confidence: float = 1.0


class Sample(BaseModel):
    image_path: Path
    width: int
    height: int
    annotations: list[Annotation] = Field(default_factory=list)
    source: str  # e.g. "rico", "figma2code"
    group_id: str  # split unit: app package / Figma file key (variants share their parent's)
    sample_id: str
    parent_id: str | None = None  # set for synthetic variants
    meta: dict = Field(default_factory=dict)

    @model_validator(mode="after")
    def _check(self) -> "Sample":
        if self.width <= 0 or self.height <= 0:
            raise ValueError("image size must be positive")
        return self
