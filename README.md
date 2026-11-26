# element

Workspace for an end-to-end computer-vision pipeline that locates Android UI
elements on screen and returns tap coordinates, replacing slow multimodal LLM
vision calls in an agentic workflow with a local, sub-50ms pipeline.

This single git repository hosts three sub-projects. Each is independently
versioned/built, but they share one source-control history and one contract
(`ARCHITECTURE.md` + `manifest.schema.json`).

## Repos / modules

| Path                    | Language | Role                                                                 |
|--------------------------|----------|-----------------------------------------------------------------------|
| `figma-ui-trainer/`       | Python (uv) | Trains detection/classification models. Pretrains on a public Android UI dataset (RICO/Enrico-style), fine-tunes on exact bboxes/classes derived from Figma file geometry via the Figma REST API. Exports static-shape ONNX, quantizes to INT8, and writes a `manifest.json` describing the artifact. |
| `ui-vision-inference/`    | TypeScript (npm, `@element/ui-vision`) | Ultra-low-latency inference package. Loads the ONNX artifacts produced by the trainer, runs a fast YOLOv8-nano path and a precision MobileSAM+MobileNetV3-Small path, and returns UI element detections with device-scaled tap coordinates. Consumed by an external MCP tool. Does **not** talk to ADB and does **not** render any UI. |
| `scripts/`                | TypeScript (tsx, npm) | Workspace glue: promotes trained artifacts from `figma-ui-trainer/artifacts/` into `ui-vision-inference/models/`, validates `manifest.json` against the root schema, and runs latency regression benchmarks. |

## The contract

The trainer (producer) and the inference package + scripts (consumers) agree
on a single artifact handoff contract, documented in `ARCHITECTURE.md` and
enforced by `manifest.schema.json` at the repo root. Nothing about model
internals needs to be shared beyond that manifest plus the ONNX files it
describes.

## High-level flow

1. `figma-ui-trainer` pulls data from pluggable `DataSource`s (public dataset
   seed data, Figma-derived fine-tuning data, and an experimental web-scraper
   source), trains the fast and precision path models, exports/optimizes/
   quantizes them to ONNX, and writes a version directory under `artifacts/`
   containing the ONNX files + `manifest.json`.
2. `scripts/promote-models.ts` copies a chosen artifact version into
   `ui-vision-inference/models/` after validating it against
   `manifest.schema.json`.
3. `ui-vision-inference` (`@element/ui-vision`) loads those models at
   startup into a warm `onnxruntime-node` session and exposes
   `findInteractableElements(imageBuffer, options?)`, returning UI element
   detections (class, bbox, confidence, tap center `x`/`y`) in device
   coordinates.
4. An external MCP tool (not part of this workspace) calls
   `findInteractableElements`, and is itself responsible for issuing
   `adb shell input tap <x> <y>` with the returned coordinates. This
   workspace never invokes ADB.

See `ARCHITECTURE.md` for the detailed input/output contract and dual-path
latency rationale.
