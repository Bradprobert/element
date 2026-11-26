# Architecture & Contract

This document is the authoritative contract between `figma-ui-trainer`
(producer of models) and `ui-vision-inference` + `scripts` (consumers).
It intentionally says nothing about model internals beyond what the
consumers need to know.

## 1. Input / output contract (`@element/ui-vision`)

### Input

One of:
- A PNG-encoded screenshot buffer (`Buffer` / `Uint8Array`), or
- A raw RGBA pixel buffer plus explicit `{ width, height }`.

Optional `FindOptions` (see `ui-vision-inference/src/types.ts`) select the
path (`"fast" | "precision" | "auto"`), a confidence threshold, and the
target device resolution for coordinate scaling (defaults to the input
image's own resolution if omitted).

### Output

JSON array of detections:

```jsonc
[
  {
    "class": "button",          // one of labels.yaml taxonomy
    "bbox": { "x": 120, "y": 880, "width": 240, "height": 96 }, // device px
    "confidence": 0.94,
    "x": 240,                    // tap center, device-scaled, int px
    "y": 928
  }
]
```

`x`/`y` are the tap-center coordinates in the *target device's* coordinate
space (e.g. 1080x2400), already un-letterboxed and rescaled from the
model's static input shape. The package returns coordinates only; it is the
caller's (MCP tool's) responsibility to run
`adb shell input tap <x> <y>`. No ADB code lives in this workspace.

## 2. Dual-path rationale

Two inference paths trade off latency against precision. Callers (or the
`"auto"` heuristic in `findInteractableElements`) pick per-call.

### Fast path — YOLOv8-nano, single pass

- Target: **15-35ms** end-to-end (CPU, static 640x640 input).
- Single-stage anchor-free detector, directly predicts class + bbox.
- Good default for dense UI screens where every screen changes and we
  cannot rely on caching.

### Precision path — MobileSAM + MobileNetV3-Small classifier

- Target: **45-80ms** end-to-end (CPU) on a *new/changed* screen.
- MobileSAM produces class-agnostic region proposals/masks -> boxes;
  MobileNetV3-Small classifies each proposal into the UI taxonomy.
- Higher-fidelity boxes (useful for small/overlapping targets) at the cost
  of two forward passes.
- **Embedding cache**: MobileSAM's image embedding is the expensive part.
  `src/cache/screenHashCache.ts` hashes the incoming screen buffer; on a
  cache hit (unchanged screen) we reuse the cached embedding and only rerun
  the lightweight decode + classification, targeting **<10ms**. This makes
  the precision path viable for repeated polling of a mostly-static screen.

### Choosing a path

`"auto"` mode (see `src/pipelines/` and `src/api/findInteractableElements.ts`)
is expected to default to the fast path, and fall back to / opportunistically
use the precision path when the screen-hash cache indicates a repeat screen
(near-free precision refinement) or when the caller explicitly asks for
higher accuracy. Exact heuristic is a TODO in the stub.

## 3. Artifact handoff: `manifest.json`

`figma-ui-trainer` is the **producer**. Each training/export run writes a
version directory under `figma-ui-trainer/artifacts/<version>/` containing:

```
artifacts/<version>/
  fast_path.onnx
  precision_sam.onnx
  precision_classifier.onnx
  manifest.json
```

`manifest.json` MUST conform to `manifest.schema.json` at the repo root.
`ui-vision-inference` and `scripts` are **consumers**: `scripts/promote-
models.ts` validates a given version's `manifest.json` against the schema
before copying the ONNX files + manifest into
`ui-vision-inference/models/{fast_path,precision_path}/`, and
`scripts/ci/check-manifest.ts` runs the same validation in CI.

The manifest fields (see `manifest.schema.json` for the normative
definition) cover:

- `modelVersion` — semver-ish string identifying this export.
- `inputShape` — static `[width, height]` the ONNX graph was exported with.
- `letterbox` — padding/scale metadata (`padTop`, `padBottom`, `padLeft`,
  `padRight`, `scale`) so the inference package can un-letterbox detections
  back to original image coordinates before device-scaling them.
- `labelMap` — index -> class name, must match `labels/labels.yaml`.
- `quantization` — `"fp32"` or `"int8"`.
- `executionProvidersTested` — ONNX Runtime execution providers this
  artifact was validated against (e.g. `["cpu", "coreml"]`).
- `latencyMs` — measured `{ p50, p95, p99 }` per path, from
  `figma-ui-trainer/src/figma_ui_trainer/eval/latency_bench.py` and/or
  `scripts/bench/latency-regression.ts`.

No other implicit contract exists between the two sides — if the inference
package needs something from the trainer, it goes in the manifest schema
first.
