// INT8 vs FP32 benchmark runner: reports p50/p95/p99 and fails on regression
// vs a configured threshold. Writes results in the shape of report-template.md.
// TODO: load models from ui-vision-inference/models, run N warm iterations,
// compare against previous run / manifest.json latencyMs.

async function runLatencyRegression(): Promise<void> {
  throw new Error("TODO: implement runLatencyRegression");
}

void runLatencyRegression;
