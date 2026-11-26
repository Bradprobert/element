// Fast path: YOLOv8-nano single-pass detection. Target 15-35ms end-to-end
// (CPU, static 640x640 input). See ARCHITECTURE.md section 2.
// TODO: wire sessionManager + preprocess + decodeDetections + nms + rescale.

export async function runFastPath(_imageBuffer: Buffer): Promise<never> {
  throw new Error("TODO: implement runFastPath");
}
