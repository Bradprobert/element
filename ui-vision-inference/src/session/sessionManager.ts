// Singleton warm onnxruntime-node InferenceSession manager.
// TODO: lazily create + cache InferenceSessions per model path.
// NOTE: tune `intraOpNumThreads` (onnxruntime-node SessionOptions) once
// latency benchmarks exist -- too many threads can hurt tail latency on
// small models like YOLOv8-nano under concurrent calls.

export function getSession(_modelPath: string): never {
  throw new Error("TODO: implement getSession");
}
