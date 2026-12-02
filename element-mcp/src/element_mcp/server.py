"""Open-source Python stdio MCP server (`element-mcp`).

Run:
    element-mcp --model-dir /path/to/artifacts/v0.1.0
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Literal

try:
    from mcp.server.mcpserver import MCPServer
except ImportError:  # mcp < 2.0 fallback
    from mcp.server.fastmcp import FastMCP as MCPServer  # type: ignore[assignment]

from .engine.postprocess import render_wireframe_svg as build_wireframe_svg
from .engine.postprocess import to_compact_prompt_list, to_tap_only_list
from .engine.preprocess import decode_image
from .engine.session import VisionEngine, detect_execution_providers
from .engine.weights import download_release_artifact, resolve_model_dir

mcp = MCPServer("element-mcp")
_MODEL_DIR_OVERRIDE: Path | None = None
_ENGINE: VisionEngine | None = None


def get_engine() -> VisionEngine:
    global _ENGINE
    if _ENGINE is None:
        mdir = resolve_model_dir(_MODEL_DIR_OVERRIDE)
        _ENGINE = VisionEngine(mdir)
    return _ENGINE


@mcp.tool()
def find_interactable_elements(
    image_path: str | None = None,
    image_base64: str | None = None,
    device_width: int | None = None,
    device_height: int | None = None,
    platform: Literal["android", "ios"] = "android",
    scale_factor: float = 1.0,
    min_confidence: float = 0.25,
    merge: bool = True,
    output_format: Literal["compact", "tap_only", "json"] = "compact",
) -> str:
    """Locate interactive Android/iOS UI elements and return tap coordinates.

    Returns compact prompt lines (`[i] class @(x,y) WxH conf`), tap-only lines,
    or full JSON depending on `output_format`. Never invokes ADB.
    """
    engine = get_engine()
    dets, timing = engine.detect(
        image_path=image_path,
        image_base64=image_base64,
        device_width=device_width,
        device_height=device_height,
        scale_factor=scale_factor,
        min_confidence=min_confidence,
        merge=merge,
    )
    if output_format == "compact":
        lines = to_compact_prompt_list(dets)
        header = f"# {len(lines)} elements ({platform}, {timing['total_ms']}ms, {engine.active_providers[0]})"
        return "\n".join([header, *lines])
    if output_format == "tap_only":
        return "\n".join(to_tap_only_list(dets))
    return json.dumps({"platform": platform, "timing": timing, "elements": dets}, indent=2)


@mcp.tool()
def get_model_info() -> str:
    """Return active ONNX model manifest, execution providers, and supported taxonomy."""
    try:
        engine = get_engine()
        return json.dumps(
            {
                "status": "ready",
                "model_dir": str(engine.model_dir),
                "onnx_file": engine.onnx_path.name,
                "active_providers": engine.active_providers,
                "manifest": engine.manifest.model_dump(),
            },
            indent=2,
        )
    except FileNotFoundError as exc:
        return json.dumps(
            {
                "status": "uninitialized",
                "available_providers": detect_execution_providers(),
                "error": str(exc),
            },
            indent=2,
        )


@mcp.tool()
def render_wireframe_svg(
    image_path: str | None = None,
    image_base64: str | None = None,
    min_confidence: float = 0.25,
) -> str:
    """Render an annotated SVG wireframe overlay of detected UI elements for debugging."""
    im = decode_image(image_path=image_path, image_base64=image_base64)
    engine = get_engine()
    dets, _ = engine.detect(
        image_path=image_path,
        image_base64=image_base64,
        min_confidence=min_confidence,
        merge=True,
    )
    return build_wireframe_svg(dets, im.width, im.height)


def main(argv: list[str] | None = None) -> None:
    global _MODEL_DIR_OVERRIDE
    ap = argparse.ArgumentParser(description="element-mcp stdio server")
    ap.add_argument("--model-dir", type=Path, default=None, help="Directory containing manifest.json & fast_path.onnx")
    ap.add_argument(
        "--download-weights",
        action="store_true",
        help="Download manifest.json and ONNX weights from GitHub Releases into the local cache and exit",
    )
    args = ap.parse_args(argv)
    if args.download_weights:
        dest = download_release_artifact(dest_dir=args.model_dir)
        print(f"Downloaded weights to {dest}")
        return
    if args.model_dir:
        _MODEL_DIR_OVERRIDE = args.model_dir
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
