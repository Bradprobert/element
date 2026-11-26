// Accept PNG or raw RGBA buffer input via sharp, normalize to a known shape.
// TODO: detect PNG vs raw RGBA (require explicit width/height for raw), decode via sharp.

export function decodeImageBuffer(_input: Buffer | Uint8Array): never {
  throw new Error("TODO: implement decodeImageBuffer");
}
