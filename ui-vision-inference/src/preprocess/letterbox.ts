// Resize + pad image to the model's static input shape, tracking
// padTop/padBottom/padLeft/padRight/scale (mirrors manifest.schema.json
// `letterbox`) so postprocess/rescale.ts can invert it.

export function letterbox(_image: unknown, _targetSize: [number, number]): never {
  throw new Error("TODO: implement letterbox");
}
