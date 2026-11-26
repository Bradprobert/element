// Auto-detect best available onnxruntime-node execution provider.
// TODO: probe for CUDAExecutionProvider / CoreMLExecutionProvider / DirectML
// availability on the host, falling back to "cpu".

export function detectExecutionProviders(): string[] {
  throw new Error("TODO: implement detectExecutionProviders");
}
