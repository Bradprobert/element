// Un-letterbox model-space boxes and rescale to the original/target device
// resolution (e.g. 1080x2400), computing the tap center (x, y).
// TODO: invert letterbox.ts transform using manifest `letterbox` metadata.

export function rescaleToDevice(_boxes: unknown[], _deviceResolution: { width: number; height: number }): never {
  throw new Error("TODO: implement rescaleToDevice");
}
