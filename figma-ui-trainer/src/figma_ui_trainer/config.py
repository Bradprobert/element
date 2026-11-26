"""Central configuration for figma-ui-trainer.

TODO: Flesh out into a pydantic-settings `BaseSettings` subclass that reads
from environment variables / a .env file (e.g. FIGMA_API_TOKEN) and exposes:

- Filesystem paths: data/raw, data/interim, data/processed/{train,val,
  calibration}, artifacts/.
- Hyperparameters for fast_path and precision_path training runs.
- Static input sizes: fast path 640x640, precision path classifier likely
  768x768 (TODO confirm against MobileSAM/MobileNetV3-Small input reqs).
- Export settings: quantization target (fp32/int8), ONNX opset version.
"""

from __future__ import annotations

# TODO: from pydantic_settings import BaseSettings, SettingsConfigDict


# TODO: replace with a real pydantic Settings class, e.g.:
#
# class Settings(BaseSettings):
#     model_config = SettingsConfigDict(env_file=".env", env_prefix="FIGMA_UI_TRAINER_")
#
#     figma_api_token: str | None = None
#
#     data_raw_dir: Path = Path("data/raw")
#     data_interim_dir: Path = Path("data/interim")
#     data_processed_dir: Path = Path("data/processed")
#     artifacts_dir: Path = Path("artifacts")
#
#     fast_path_input_size: tuple[int, int] = (640, 640)
#     precision_path_input_size: tuple[int, int] = (768, 768)
#
#     onnx_opset: int = 17
class Settings:  # placeholder stub, not yet a pydantic model
    """TODO: replace with pydantic_settings.BaseSettings."""

    pass


def get_settings() -> "Settings":
    """TODO: return a cached Settings() instance (e.g. functools.lru_cache)."""
    raise NotImplementedError("TODO: implement Settings loading")
