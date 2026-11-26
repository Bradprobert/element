// Sketch of an MCP tool handler calling @element/ui-vision. Not a real MCP
// server; illustrates the call-site contract only. This workspace does not
// implement the MCP tool or any ADB invocation -- that's the caller's job.
// TODO: replace with a real example once the SDK surface is stable.

import { findInteractableElements } from "../src/index.js";

async function handleLocateUiElementTool(screenshotPngBuffer: Buffer) {
  const detections = await findInteractableElements(screenshotPngBuffer, {
    path: "auto",
    deviceResolution: { width: 1080, height: 2400 },
  });

  // Caller (MCP tool) decides what to do next, e.g.:
  //   adb shell input tap <detections[i].x> <detections[i].y>
  // That adb invocation is NOT part of this package.
  return detections;
}

void handleLocateUiElementTool; // TODO: remove once wired into a real example
