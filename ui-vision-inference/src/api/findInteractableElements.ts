// Top-level orchestration: decodes input, picks fast vs precision path
// (per FindOptions.path, default "auto"), returns DetectionResult.
// TODO: implement "auto" heuristic (e.g. prefer fast path; opportunistically
// use precision path on screenHashCache hits). See ARCHITECTURE.md section 2.

import type { DetectionResult, FindOptions } from "../types.js";

export async function findInteractableElements(
  _imageBuffer: Buffer | Uint8Array,
  _options?: FindOptions,
): Promise<DetectionResult> {
  throw new Error("TODO: implement findInteractableElements");
}
