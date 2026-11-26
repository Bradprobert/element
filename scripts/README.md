# scripts

Workspace glue scripts (TypeScript, run via `tsx`, npm-managed). Not published;
not part of either the trainer or the inference package.

- `promote-models.ts` — copies/validates a trained artifact version from
  `figma-ui-trainer/artifacts/<version>/` into `ui-vision-inference/models/`.
- `bench/latency-regression.ts` — runs INT8 vs FP32 latency benchmarks and
  checks for regressions against thresholds.
- `ci/check-manifest.ts` — validates a `manifest.json` against the root
  `manifest.schema.json`, intended to run in CI before promotion.

Status: scaffold only, all scripts are stubs with TODOs.
