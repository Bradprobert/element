"""Central configuration for figma-ui-trainer (pydantic-settings).

Override any field via env var with prefix FIGMA_UI_TRAINER_ (or a .env file),
e.g. FIGMA_UI_TRAINER_SEED=7, FIGMA_UI_TRAINER_FIGMA_API_TOKEN=...
`figma_api_token` also falls back to the standard `FIGMA_API_TOKEN` env var.
"""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

PACKAGE_ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = PACKAGE_ROOT.parent.parent  # figma-ui-trainer/
WORKSPACE_ROOT = PROJECT_ROOT.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_prefix="FIGMA_UI_TRAINER_", extra="ignore"
    )

    figma_api_token: str | None = None

    # Filesystem layout
    data_raw_dir: Path = PROJECT_ROOT / "data" / "raw"
    data_interim_dir: Path = PROJECT_ROOT / "data" / "interim"
    data_processed_dir: Path = PROJECT_ROOT / "data" / "processed"
    artifacts_dir: Path = PROJECT_ROOT / "artifacts"
    labels_file: Path = PACKAGE_ROOT / "labels" / "labels.yaml"
    mappings_dir: Path = PACKAGE_ROOT / "labels" / "mappings"
    figma_kits_file: Path = PROJECT_ROOT / "configs" / "figma_kits.yaml"

    # Clean-room data source directories under data_raw_dir
    figma_rest_dir: Path = PROJECT_ROOT / "data" / "raw" / "figma_rest"
    figma_plugin_dir: Path = PROJECT_ROOT / "data" / "raw" / "figma_plugin"
    oss_dom_dir: Path = PROJECT_ROOT / "data" / "raw" / "oss_dom"

    # Model input sizes (width, height)
    fast_path_input_size: tuple[int, int] = (384, 640)
    precision_path_input_size: tuple[int, int] = (768, 768)
    crop_size: int = 224

    # Export
    onnx_opset: int = 17

    # Dataset build
    seed: int = 0
    split_train: float = 0.85
    split_val: float = 0.10  # remainder (1 - train - val) is calibration pool
    calibration_max_images: int = 500
    max_image_side: int = 1280  # stored image long-side cap
    min_box_px: int = 4  # in stored-image pixels
    min_crop_px: int = 8
    crop_pad_frac: float = 0.10
    crop_max_per_class: int = 20000

    # Source filters
    figma_max_frame_width_pt: float = 520.0  # keep phone-width frames only
    figma_min_aspect: float = 1.4  # frame height/width
    figma_max_aspect: float = 2.8
    figma_max_variants: int = 8

    @model_validator(mode="after")
    def _resolve_tokens_and_dirs(self) -> "Settings":
        if not self.figma_api_token:
            self.figma_api_token = os.environ.get("FIGMA_API_TOKEN")
        # If data_raw_dir was overridden (e.g. in tests), anchor default source subdirs under it.
        default_raw = PROJECT_ROOT / "data" / "raw"
        if self.data_raw_dir != default_raw:
            if self.figma_rest_dir == default_raw / "figma_rest":
                self.figma_rest_dir = self.data_raw_dir / "figma_rest"
            if self.figma_plugin_dir == default_raw / "figma_plugin":
                self.figma_plugin_dir = self.data_raw_dir / "figma_plugin"
            if self.oss_dom_dir == default_raw / "oss_dom":
                self.oss_dom_dir = self.data_raw_dir / "oss_dom"
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
