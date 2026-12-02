"""Figma-derived clean-room samples.

Two backends share the same node->annotation logic (`parse_frame`):

* `FigmaRestSource`: Live Figma REST API scraper (`GET /v1/files/:key?plugin_data=shared`,
  `GET /v1/images/:key?scale=2&format=png`) targeting open-source Community UI kits
  configured in `configs/figma_kits.yaml` (cached locally under `data/raw/figma_rest/`).
* `FigmaPluginSource`: Reads exact-labeled mobile screen bundles exported by
  `figma-data-plugin/` under `data/raw/figma_plugin/`.

Geometry rules:
- `absoluteBoundingBox` of nodes is in the frame's coordinate space; subtract the root
  frame origin, multiply by scale = png_width / frame_width (renders are 2x).
- Skip `visible: false` nodes (and subtrees) and opacity 0; clip to ancestors with
  `clipsContent` and to the frame.
- Explicit plugin metadata (`sharedPluginData.element.class`) takes priority over
  component-set and layer-name matching.
"""

from __future__ import annotations

import json
import re
import time
from collections.abc import Iterator
from pathlib import Path

import requests
import yaml
from PIL import Image

from ...config import Settings, get_settings
from ...labels import load_mapper
from ..schema import Annotation, BBox, Sample
from .base import DataSource

ICON_MAX_PT = 64.0  # vectors larger than this are illustrations, not icons
MIN_NODE_PT = 2.0
SKIP_SUBTREE = re.compile(
    r"status\s*-?\s*bar|home\s*indicator|keyboard|dynamic\s*island|\bnotch\b", re.I
)
CONTAINER_TYPES = {"INSTANCE", "COMPONENT", "FRAME", "GROUP", "RECTANGLE", "COMPONENT_SET"}
VECTOR_TYPES = {"VECTOR", "SVG_ASSET", "BOOLEAN_OPERATION", "STAR", "LINE", "ELLIPSE", "POLYGON"}
FIGMA_API_BASE = "https://api.figma.com/v1"


def _bb(node: dict) -> dict | None:
    return node.get("absoluteBoundingBox")


def _has_image_fill(node: dict) -> bool:
    return any(f.get("type") == "IMAGE" and f.get("visible", True) for f in node.get("fills") or [])


def _intersect(a: tuple[float, float, float, float], b: tuple[float, float, float, float]):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[2], b[2]), min(a[3], b[3])
    return (x1, y1, x2, y2) if x2 > x1 and y2 > y1 else None


def _extract_plugin_class(node: dict) -> str | None:
    """Read explicit element taxonomy tag written by figma-data-plugin."""
    shared = node.get("sharedPluginData") or {}
    el_ns = shared.get("element")
    if isinstance(el_ns, dict):
        cls = el_ns.get("class")
        if cls:
            return str(cls)
    pdata = node.get("pluginData") or {}
    if isinstance(pdata, dict) and pdata.get("element_class"):
        return str(pdata["element_class"])
    return None


def _enriched_name(node: dict, components: dict | None, component_sets: dict | None) -> str:
    name = node.get("name", "")
    cid = node.get("componentId")
    if cid and components and cid in components:
        comp = components[cid] or {}
        comp_name = comp.get("name", "")
        set_id = comp.get("componentSetId")
        set_name = (component_sets or {}).get(set_id, {}).get("name", "") if set_id else ""
        parts = [p for p in (set_name, comp_name, name) if p]
        if parts:
            return "/".join(dict.fromkeys(parts))
    return name


def parse_frame(
    document: dict,
    png_w: int,
    png_h: int,
    components: dict | None = None,
    component_sets: dict | None = None,
) -> list[Annotation] | None:
    """Convert a Figma frame node tree into raw-labeled annotations in PNG pixel space.

    Returns None if the frame geometry does not match the render (skip the sample).
    Raw label format:
      - "PLUGIN|<class>" for explicit figma-data-plugin tags
      - "TEXT|<name>", "VECTOR_ICON|<name>", "IMAGE_FILL|<name>", or "<NODE_TYPE>|<name>"
    """
    root_bb = _bb(document)
    if not root_bb or root_bb["width"] <= 0 or root_bb["height"] <= 0:
        return None
    scale = png_w / root_bb["width"]
    if abs(root_bb["height"] * scale - png_h) > 0.02 * png_h + 2:
        return None
    ox, oy = root_bb["x"], root_bb["y"]
    frame_rect = (0.0, 0.0, float(png_w), float(png_h))
    out: list[Annotation] = []

    def visit(node: dict, clip: tuple[float, float, float, float], is_root: bool) -> None:
        if node.get("visible") is False or node.get("opacity") == 0:
            return
        if not is_root and SKIP_SUBTREE.search(node.get("name", "")):
            return
        bb = _bb(node)
        child_clip = clip
        if bb and not is_root:
            rect = (
                (bb["x"] - ox) * scale,
                (bb["y"] - oy) * scale,
                (bb["x"] - ox + bb["width"]) * scale,
                (bb["y"] - oy + bb["height"]) * scale,
            )
            ntype = node.get("type", "")
            name = _enriched_name(node, components, component_sets)
            w_pt, h_pt = bb["width"], bb["height"]
            plugin_cls = _extract_plugin_class(node)
            label = None
            if plugin_cls:
                label = f"PLUGIN|{plugin_cls}"
            elif ntype == "TEXT":
                label = f"TEXT|{name}"
            elif ntype in VECTOR_TYPES:
                if max(w_pt, h_pt) <= ICON_MAX_PT:
                    label = f"VECTOR_ICON|{name}"
            elif ntype in CONTAINER_TYPES:
                label = f"IMAGE_FILL|{name}" if _has_image_fill(node) else f"{ntype}|{name}"

            if label and min(w_pt, h_pt) >= MIN_NODE_PT:
                vis = _intersect(rect, clip)
                if vis is not None:
                    full = (rect[2] - rect[0]) * (rect[3] - rect[1])
                    seen = (vis[2] - vis[0]) * (vis[3] - vis[1])
                    frame_area = png_w * png_h
                    # Drop full-frame background rects/containers, keep mostly-visible boxes
                    if full > 0 and seen / full >= 0.5 and not (
                        ntype != "TEXT" and not plugin_cls and seen > 0.9 * frame_area
                    ):
                        out.append(
                            Annotation(
                                bbox=BBox(
                                    x=vis[0],
                                    y=vis[1],
                                    width=vis[2] - vis[0],
                                    height=vis[3] - vis[1],
                                ),
                                raw_label=label,
                            )
                        )
            if node.get("clipsContent") and ntype != "TEXT":
                child_clip = _intersect(clip, rect) or (0.0, 0.0, 0.0, 0.0)
        for ch in node.get("children") or []:
            if isinstance(ch, dict):
                visit(ch, child_clip, False)

    visit(document, frame_rect, True)
    return out


class _FigmaBaseSource(DataSource):
    def __init__(self, settings: Settings | None = None):
        self.s = settings or get_settings()
        self._mapper = load_mapper("figma", self.s.mappings_dir)
        self.skipped = {"desktop_or_odd_aspect": 0, "geometry_mismatch": 0, "no_document": 0, "render_missing": 0}

    def map_label(self, raw_label: str) -> tuple[str | None, bool]:
        ntype, _, name = raw_label.partition("|")
        if ntype == "PLUGIN":
            return self._mapper.map(name)
        if ntype == "TEXT":
            return "text_label", True
        if ntype == "IMAGE_FILL":
            cls, _ = self._mapper.map(name)
            return ("image" if cls in (None, "image") else cls), True
        if ntype == "VECTOR_ICON":
            return "icon", True
        return self._mapper.map(name)

    def _is_phone_frame(self, doc: dict) -> bool:
        bb = _bb(doc)
        if not bb or bb.get("width", 0) <= 0 or bb.get("height", 0) <= 0:
            self.skipped["no_document"] += 1
            return False
        aspect = bb["height"] / bb["width"]
        if bb["width"] > self.s.figma_max_frame_width_pt or not (
            self.s.figma_min_aspect <= aspect <= self.s.figma_max_aspect
        ):
            self.skipped["desktop_or_odd_aspect"] += 1
            return False
        return True


class FigmaRestSource(_FigmaBaseSource):
    """Live Figma REST API scraper targeting Community kits in `configs/figma_kits.yaml`."""

    name = "figma_rest"

    def __init__(
        self,
        settings: Settings | None = None,
        limit: int | None = None,
        kits: list[dict] | None = None,
        render_scale: int = 2,
        batch_size: int = 40,
    ):
        super().__init__(settings)
        self.root = self.s.figma_rest_dir
        self.files_dir = self.root / "files"
        self.images_dir = self.root / "images"
        self.limit = limit
        self.render_scale = render_scale
        self.batch_size = batch_size
        self.kits = kits if kits is not None else self._load_enabled_kits()
        self._session = requests.Session()

    def _load_enabled_kits(self) -> list[dict]:
        p = self.s.figma_kits_file
        if not p.exists():
            return []
        spec = yaml.safe_load(p.read_text()) or {}
        return [k for k in (spec.get("kits") or []) if k.get("enabled")]

    def _request_json(self, url: str, params: dict | None = None, max_retries: int = 5) -> dict:
        token = self.s.figma_api_token
        if not token:
            raise RuntimeError(
                "Figma API token missing. Set FIGMA_API_TOKEN or FIGMA_UI_TRAINER_FIGMA_API_TOKEN."
            )
        headers = {"X-Figma-Token": token}
        for attempt in range(max_retries):
            resp = self._session.get(url, headers=headers, params=params, timeout=60)
            if resp.status_code == 429 or resp.status_code >= 500:
                wait = float(resp.headers.get("Retry-After", 2**attempt))
                time.sleep(min(wait, 60.0))
                continue
            resp.raise_for_status()
            return resp.json()
        resp.raise_for_status()
        return {}

    def _get_file_tree(self, file_key: str) -> dict:
        self.files_dir.mkdir(parents=True, exist_ok=True)
        cache_path = self.files_dir / f"{file_key}.json"
        if cache_path.exists():
            return json.loads(cache_path.read_text())
        data = self._request_json(
            f"{FIGMA_API_BASE}/files/{file_key}",
            params={"plugin_data": "shared"},
        )
        cache_path.write_text(json.dumps(data))
        return data

    def _collect_phone_frames(self, file_doc: dict) -> list[dict]:
        """Collect phone-sized top-level screens across all pages (skipping raw component sheets)."""
        frames: list[dict] = []
        document = file_doc.get("document") or {}
        for page in document.get("children") or []:
            if page.get("type") != "CANVAS":
                continue
            for node in page.get("children") or []:
                if node.get("visible") is False:
                    continue
                if node.get("type") in ("FRAME", "COMPONENT") and self._is_phone_frame(node):
                    frames.append(node)
        return frames

    def _ensure_renders(self, file_key: str, frames: list[dict]) -> dict[str, Path]:
        self.images_dir.mkdir(parents=True, exist_ok=True)
        paths: dict[str, Path] = {}
        missing_ids: list[str] = []
        for fr in frames:
            nid = str(fr["id"])
            safe_id = nid.replace(":", "-").replace(";", "_")
            out = self.images_dir / f"{file_key}_{safe_id}.png"
            paths[nid] = out
            if not out.exists():
                missing_ids.append(nid)

        for i in range(0, len(missing_ids), self.batch_size):
            chunk = missing_ids[i : i + self.batch_size]
            res = self._request_json(
                f"{FIGMA_API_BASE}/images/{file_key}",
                params={"ids": ",".join(chunk), "scale": self.render_scale, "format": "png"},
            )
            urls = res.get("images") or {}
            for nid in chunk:
                url = urls.get(nid)
                if not url:
                    continue
                img_resp = self._session.get(url, timeout=60)
                img_resp.raise_for_status()
                paths[nid].write_bytes(img_resp.content)
        return paths

    def iter_samples(self) -> Iterator[Sample]:
        n = 0
        for kit in self.kits:
            file_key = kit["file_key"]
            file_doc = self._get_file_tree(file_key)
            components = file_doc.get("components") or {}
            component_sets = file_doc.get("componentSets") or {}
            frames = self._collect_phone_frames(file_doc)
            if self.limit is not None:
                frames = frames[: max(0, self.limit - n)]
            if not frames:
                continue
            renders = self._ensure_renders(file_key, frames)
            for fr in frames:
                nid = str(fr["id"])
                img_path = renders.get(nid)
                if not img_path or not img_path.exists():
                    self.skipped["render_missing"] += 1
                    continue
                with Image.open(img_path) as im:
                    w, h = im.size
                anns = parse_frame(fr, w, h, components=components, component_sets=component_sets)
                if anns is None:
                    self.skipped["geometry_mismatch"] += 1
                    continue
                safe_id = nid.replace(":", "-").replace(";", "_")
                bb = _bb(fr) or {}
                yield Sample(
                    image_path=img_path,
                    width=w,
                    height=h,
                    annotations=anns,
                    source=self.name,
                    group_id=file_key,
                    sample_id=f"figma_rest_{file_key}_{safe_id}",
                    meta={
                        "platform": kit.get("platform", "both"),
                        "kit_id": kit.get("id", file_key),
                        "license": kit.get("license", "unknown"),
                        "frame_pt": [bb.get("width", 0), bb.get("height", 0)],
                    },
                )
                n += 1
                if self.limit and n >= self.limit:
                    return


class FigmaPluginSource(_FigmaBaseSource):
    """Reads exact-tagged screen bundles exported by `figma-data-plugin/`."""

    name = "figma_plugin"

    def __init__(self, settings: Settings | None = None, limit: int | None = None):
        super().__init__(settings)
        self.root = self.s.figma_plugin_dir
        self.limit = limit

    def iter_samples(self) -> Iterator[Sample]:
        if not self.root.exists():
            return
        n = 0
        for manifest_path in sorted(self.root.rglob("manifest.json")):
            bundle_dir = manifest_path.parent
            manifest = json.loads(manifest_path.read_text())
            kit_id = manifest.get("kit_id", bundle_dir.name)
            file_key = manifest.get("file_key", bundle_dir.name)
            for entry in manifest.get("frames") or []:
                img_path = bundle_dir / entry["image"]
                tree_path = bundle_dir / entry["tree"]
                if not img_path.exists() or not tree_path.exists():
                    self.skipped["render_missing"] += 1
                    continue
                doc = json.loads(tree_path.read_text())
                if not self._is_phone_frame(doc):
                    continue
                with Image.open(img_path) as im:
                    w, h = im.size
                anns = parse_frame(doc, w, h)
                if anns is None:
                    self.skipped["geometry_mismatch"] += 1
                    continue
                sid = entry.get("sample_id") or f"figma_plugin_{kit_id}_{img_path.stem}"
                yield Sample(
                    image_path=img_path,
                    width=w,
                    height=h,
                    annotations=anns,
                    source=self.name,
                    group_id=str(entry.get("group_id") or file_key),
                    sample_id=sid,
                    meta={
                        "platform": entry.get("platform", manifest.get("platform", "both")),
                        "kit_id": kit_id,
                        "theme": entry.get("theme", "light"),
                        "license": manifest.get("license", "Apache-2.0"),
                    },
                )
                n += 1
                if self.limit and n >= self.limit:
                    return


def validate_kits(kits_file: Path | None = None, ping: bool = False) -> int:
    """Validate `configs/figma_kits.yaml` and token configuration (offline unless `ping=True`)."""
    settings = get_settings()
    path = kits_file or settings.figma_kits_file
    if not path.exists():
        print(f"ERROR: kits config not found: {path}")
        return 1

    spec = yaml.safe_load(path.read_text())
    if not isinstance(spec, dict) or not isinstance(spec.get("kits"), list):
        print(f"ERROR: {path} must contain a top-level 'kits' list")
        return 1

    errors: list[str] = []
    seen_ids: set[str] = set()
    enabled_kits: list[dict] = []
    valid_platforms = {"android", "ios", "both"}

    for idx, kit in enumerate(spec["kits"]):
        if not isinstance(kit, dict):
            errors.append(f"kits[{idx}]: entry must be a mapping")
            continue
        kit_id = kit.get("id")
        if not isinstance(kit_id, str) or not kit_id.strip():
            errors.append(f"kits[{idx}]: missing non-empty 'id'")
            kit_id = f"kits[{idx}]"
        elif kit_id in seen_ids:
            errors.append(f"{kit_id}: duplicate kit id")
        else:
            seen_ids.add(kit_id)

        platform = kit.get("platform")
        if platform not in valid_platforms:
            errors.append(f"{kit_id}: invalid platform {platform!r} (expected one of {sorted(valid_platforms)})")

        if not isinstance(kit.get("license"), str) or not kit["license"].strip():
            errors.append(f"{kit_id}: missing 'license'")

        enabled = kit.get("enabled")
        if not isinstance(enabled, bool):
            errors.append(f"{kit_id}: 'enabled' must be a boolean")
            enabled = False

        file_key = kit.get("file_key")
        is_placeholder = not isinstance(file_key, str) or not file_key.strip() or file_key.startswith("REPLACE_WITH_")
        if enabled and is_placeholder:
            errors.append(f"{kit_id}: enabled=true requires a real 'file_key' (not placeholder)")
        elif enabled:
            enabled_kits.append(kit)

        state = "enabled" if enabled else ("disabled (placeholder key)" if is_placeholder else "disabled")
        print(f"  - {kit_id} [{platform}, {kit.get('license', '?')}]: {state}")

    token = settings.figma_api_token
    token_status = "configured" if token else "not configured"
    print(f"Kits file: {path} ({len(spec['kits'])} total, {len(enabled_kits)} enabled)")
    print(f"FIGMA_API_TOKEN: {token_status}")

    if enabled_kits and not token:
        print("WARNING: enabled kits exist but FIGMA_API_TOKEN is not set.")

    if errors:
        for err in errors:
            print(f"ERROR: {err}")
        return 1

    if ping:
        if not token:
            print("ERROR: --ping requires FIGMA_API_TOKEN (or FIGMA_UI_TRAINER_FIGMA_API_TOKEN) to be set.")
            return 1
        headers = {"X-Figma-Token": token}
        me_resp = requests.get(f"{FIGMA_API_BASE}/me", headers=headers, timeout=30)
        if not me_resp.ok:
            print(f"ERROR: Figma /me ping failed ({me_resp.status_code}): {me_resp.text[:200]}")
            return 1
        print(f"Ping /me OK (handle={me_resp.json().get('handle', 'unknown')})")
        for kit in enabled_kits:
            fk = kit["file_key"]
            f_resp = requests.get(f"{FIGMA_API_BASE}/files/{fk}", headers=headers, params={"depth": 1}, timeout=30)
            if not f_resp.ok:
                print(f"ERROR: kit {kit['id']} ({fk}) ping failed ({f_resp.status_code})")
                return 1
            print(f"Ping kit {kit['id']} OK (name={f_resp.json().get('name', '?')!r})")

    return 0


def main(argv: list[str] | None = None) -> int:
    import argparse
    import sys

    ap = argparse.ArgumentParser(description="Figma data source utilities")
    ap.add_argument("--validate-kits", action="store_true", help="Validate configs/figma_kits.yaml and token setup")
    ap.add_argument("--ping", action="store_true", help="Verify FIGMA_API_TOKEN and enabled kits via Figma REST API")
    ap.add_argument("--kits-file", type=Path, default=None, help="Optional path to figma_kits.yaml")
    args = ap.parse_args(argv)

    if not args.validate_kits and not args.ping:
        ap.print_help()
        return 0
    return validate_kits(kits_file=args.kits_file, ping=args.ping)


if __name__ == "__main__":
    import sys

    sys.exit(main())
