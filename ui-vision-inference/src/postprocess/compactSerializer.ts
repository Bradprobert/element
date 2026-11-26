// Formats detections into a compact human/LLM-readable prompt list, e.g.
// "[0] btn_submit @(540, 1920) 0.94" -- useful for logging/debugging and for
// MCP tool responses that want a terse text summary.
// TODO: implement toCompactPromptList(detections): string[].

export function toCompactPromptList(_detections: unknown[]): never {
  throw new Error("TODO: implement toCompactPromptList");
}
