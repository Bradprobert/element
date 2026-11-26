# @element/ui-vision

Ultra-low-latency local CV pipeline that locates Android UI elements in a
screenshot and returns tap coordinates. Consumed by an external MCP tool
in place of a slow multimodal LLM vision call. This package returns
coordinates only — it never calls ADB and has no UI of its own. See the
repo root `ARCHITECTURE.md` for the full input/output contract and the
dual fast/precision path rationale.

## Status

Scaffold only. All modules under `src/` are stubs with TODOs; nothing is
wired up or published yet.

## Public API (planned)

```ts
import { findInteractableElements } from "@element/ui-vision";

const detections = await findInteractableElements(screenshotBuffer, {
  path: "auto",        // "fast" | "precision" | "auto"
  minConfidence: 0.5,
  deviceResolution: { width: 1080, height: 2400 },
});
// => [{ class: "button", bbox: {...}, confidence: 0.94, x: 540, y: 1920 }, ...]
```

See `src/types.ts` for the full `FindOptions` / `DetectionResult` shapes,
and `examples/mcp-tool-usage.ts` for an MCP tool call-site sketch.

## Models

Model weights are NOT checked into this package (`models/` is gitignored).
They are populated by `scripts/promote-models.ts` from
`figma-ui-trainer/artifacts/<version>/`. Expected layout:

```
models/
  fast_path/{model.onnx, manifest.json}
  precision_path/{mobile_sam.onnx, classifier.onnx, manifest.json}
```
