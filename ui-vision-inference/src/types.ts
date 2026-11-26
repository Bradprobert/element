// Public types matching the root ARCHITECTURE.md output contract.
// TODO: finalize field types/optionality.

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UIElement {
  class: string;
  bbox: BoundingBox;
  confidence: number;
  x: number; // tap center, device-scaled
  y: number; // tap center, device-scaled
}

export type DetectionResult = UIElement[];

export interface FindOptions {
  path?: "fast" | "precision" | "auto"; // TODO: default "auto"
  minConfidence?: number;
  deviceResolution?: { width: number; height: number };
}
