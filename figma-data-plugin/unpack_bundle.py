#!/usr/bin/env python3
"""Unpack exported Figma plugin bundles (`element_figma_bundle_*.json`) into
`figma-ui-trainer/data/raw/figma_plugin/<bundle_name>/` for dataset ingestion.

Usage:
    python figma-data-plugin/unpack_bundle.py ~/Downloads/element_figma_bundle_1700000000.json
    cd figma-ui-trainer && python -m figma_ui_trainer.data.dataset_builder ingest --source figma_plugin
"""

from __future__ import annotations

import argparse
import base64
import json
import re
import sys
from pathlib import Path

DEFAULT_OUT_DIR = Path(__file__).resolve().parent.parent / "figma-ui-trainer" / "data" / "raw" / "figma_plugin"
_SAFE_ID_RE = re.compile(r"[^a-zA-Z0-9_-]+")


def _sanitize_id(raw_id: str, index: int) -> str:
    cleaned = _SAFE_ID_RE.sub("_", str(raw_id or "")).strip("_")
    return cleaned or f"frame_{index:04d}"


def _decode_png_bytes(raw: object, sample_id: str) -> bytes:
    """Decode `pngBytes` from either a list[int] byte array or a base64 string."""
    if isinstance(raw, list):
        return bytes(raw)
    if isinstance(raw, str):
        payload = raw.split(",", 1)[1] if raw.startswith("data:") and "," in raw else raw
        return base64.b64decode(payload)
    raise ValueError(f"Entry {sample_id!r} has unsupported pngBytes type: {type(raw).__name__}")


def unpack_bundle(bundle_path: Path, out_root: Path = DEFAULT_OUT_DIR, bundle_name: str | None = None) -> tuple[Path, int]:
    """Unpack one `element_figma_bundle_*.json` into `<out_root>/<bundle_name>/`."""
    if not bundle_path.exists():
        raise FileNotFoundError(f"Bundle not found: {bundle_path}")

    payload = json.loads(bundle_path.read_text(encoding="utf-8"))
    if not isinstance(payload, dict) or not isinstance(payload.get("entries"), list):
        raise ValueError(f"{bundle_path}: expected JSON object with an 'entries' list")

    entries = payload["entries"]
    name = _sanitize_id(bundle_name or bundle_path.stem, 0)
    bundle_dir = Path(out_root) / name
    bundle_dir.mkdir(parents=True, exist_ok=True)

    frames: list[dict] = []
    seen_ids: set[str] = set()
    for idx, entry in enumerate(entries):
        if not isinstance(entry, dict):
            raise ValueError(f"{bundle_path}: entry[{idx}] must be an object")
        sample_id = _sanitize_id(str(entry.get("sample_id") or f"frame_{idx:04d}"), idx)
        if sample_id in seen_ids:
            sample_id = f"{sample_id}_{idx}"
        seen_ids.add(sample_id)

        png_data = _decode_png_bytes(entry.get("pngBytes"), sample_id)
        tree = entry.get("tree")
        if not isinstance(tree, dict):
            raise ValueError(f"{bundle_path}: entry {sample_id!r} missing 'tree' object")

        img_name = f"{sample_id}.png"
        tree_name = f"{sample_id}.json"
        (bundle_dir / img_name).write_bytes(png_data)
        (bundle_dir / tree_name).write_text(json.dumps(tree, indent=2) + "\n", encoding="utf-8")

        frames.append(
            {
                "sample_id": sample_id,
                "platform": entry.get("platform", "both"),
                "image": img_name,
                "tree": tree_name,
            }
        )

    raw_manifest = payload.get("manifest") if isinstance(payload.get("manifest"), dict) else {}
    manifest = {
        "kit_id": raw_manifest.get("kit_id", "figma_plugin_synth"),
        "file_key": raw_manifest.get("file_key", name),
        "license": raw_manifest.get("license", "Apache-2.0"),
        "frames": frames,
    }
    if "platform" in raw_manifest:
        manifest["platform"] = raw_manifest["platform"]

    (bundle_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return bundle_dir, len(frames)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="Unpack figma-data-plugin JSON bundles into figma-ui-trainer/data/raw/figma_plugin/."
    )
    ap.add_argument("bundles", nargs="+", type=Path, help="Path(s) to element_figma_bundle_*.json")
    ap.add_argument(
        "-o",
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help=f"Destination figma_plugin directory (default: {DEFAULT_OUT_DIR})",
    )
    ap.add_argument(
        "-n",
        "--bundle-name",
        default=None,
        help="Optional subdirectory name (only allowed when unpacking a single bundle)",
    )
    args = ap.parse_args(argv)

    if args.bundle_name and len(args.bundles) > 1:
        ap.error("--bundle-name can only be used with a single bundle file")

    total = 0
    for bundle in args.bundles:
        dest, count = unpack_bundle(bundle, args.out_dir, args.bundle_name)
        total += count
        print(f"Unpacked {count} screen(s) from {bundle.name} -> {dest}")

    print(
        f"Done ({total} total). Next: cd figma-ui-trainer && "
        "python -m figma_ui_trainer.data.dataset_builder ingest --source figma_plugin"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
