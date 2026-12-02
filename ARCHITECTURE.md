# Architecture & Contract

This document is the authoritative contract between `figma-ui-trainer`
(producer of clean-room models) and `element-mcp` (consumer, Python `stdio`
MCP server). All components and released weights are Apache-2.0 licensed and
trained exclusively on open-source UI libraries and Figma designs.

## 1. Input / output contract (`element-mcp`)

### Input (MCP `find_interactable_elements`)

- Either `image_path` (local screenshot file) or `image_base64` (PNG/JPEG/WebP or raw RGBA).
- Optional target scaling & filtering:
  - `device_width`, `device_height` — target device pixel/point dimensions (defaults to input image dimensions).
  - `platform` — `"android"` or `"ios"`.
  - `scale_factor` — divide pixel coordinates by `scale_factor` (e.g. `3.0` on `@3x` iOS to return logical points; `1.0` on Android `px`).
  - `min_confidence` — score threshold (default `0.25`).
  - `merge` — merge overlapping same-class contained boxes and cross-class near-duplicates (default `true`).
  - `output_format` — `"compact"` (`[i] class @(x,y) WxH conf`), `"tap_only"` (`[i] class @(x,y)`), or `"json"`.

### Output

Structured JSON elements (and/or token-minimal compact list):

```jsonc
[
  {
    "class": "button",
    "bbox": { "x": 120, "y": 880, "width": 240, "height": 96 },
    "confidence": 0.94,
    "x": 240,
    "y": 928
  }
]
```

`x`/`y` are the tap-center coordinates in the target device coordinate space,
un-letterboxed and rescaled from the model's static input shape (`[384, 640]`
portrait default). `element-mcp` never invokes ADB or device automation APIs;
the caller/agent uses the returned coordinates.

## 2. Dual-path roadmap

### Fast path (Phase 1 — active) — YOLOv8-nano, single pass
- Static portrait input `[384, 640]` (`[1, 3, 640, 384]` NCHW float32), cutting 40% of pixels/FLOPs vs `640x640` with identical vertical resolution.
- Target: **15–35 ms** end-to-end (`~14 ms` CoreML FP32, `<35 ms` CPU INT8).
- Single-stage anchor-free detector predicting all 13 UI classes directly.

### Precision path (Phase 2 — planned) — MobileSAM + MobileNetV3-Small
- Class-agnostic MobileSAM region proposals + MobileNetV3-Small classifier (`224x224` crops), paired with an image-hash embedding cache (`<10 ms` repeat screens).

## 3. Clean-room data factory

All training data comes from permissively licensed sources:
1. `figma_rest`: Figma REST API (`GET /v1/files/:key?plugin_data=shared`, `GET /v1/images/:key?scale=2`) scraping curated open-source Figma Community kits (`configs/figma_kits.yaml`).
2. `figma_plugin`: `figma-data-plugin/` procedurally synthesizes dense Android & iOS screens inside Figma from Community component sets, writes exact `sharedPluginData.element.class` tags, and exports 2x PNG + tree bundles.
3. `oss_dom`: `data-factory/dom-synth/` renders procedural Android (Material 3 / Ionic MD) and iOS (Cupertino / Ionic iOS / AntD Mobile) + shadcn screens in headless Playwright Chromium with exact `getBoundingClientRect()` ground-truth bounding boxes.

## 4. Artifact handoff: `manifest.json`

`figma-ui-trainer` writes versioned directories under `figma-ui-trainer/artifacts/<version>/`:

```text
artifacts/<version>/
  fast_path.onnx            # static [1, 3, 640, 384], opset 17 (FP32 or INT8)
  manifest.json             # validated against manifest.schema.json
```

`manifest.json` MUST validate against `manifest.schema.json` at the repo root and
carries `modelVersion`, `inputShape`, `letterbox`, `labelMap`, `quantization`,
`executionProvidersTested`, `latencyMs`, and optional `sha256`, `license`, and
`trainingSources`.
