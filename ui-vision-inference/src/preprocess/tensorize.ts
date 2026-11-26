// Write letterboxed pixel data into a pre-allocated Float32Array tensor
// (NCHW or NHWC per model requirements) to avoid per-call allocation churn.

export function tensorize(_image: unknown, _out: Float32Array): never {
  throw new Error("TODO: implement tensorize");
}
