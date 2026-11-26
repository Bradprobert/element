// Precision path: MobileSAM region proposals + MobileNetV3-Small classifier,
// two-stage. Target 45-80ms cold, <10ms on a screenHashCache hit. See
// ARCHITECTURE.md section 2.
// TODO: wire screenHashCache + sessionManager (SAM + classifier sessions) +
// decodeDetections + nms + rescale.

export async function runPrecisionPath(_imageBuffer: Buffer): Promise<never> {
  throw new Error("TODO: implement runPrecisionPath");
}
