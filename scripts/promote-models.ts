// Copies/validates figma-ui-trainer/artifacts/<version>/* into
// ui-vision-inference/models/{fast_path,precision_path}/.
// TODO: parse version arg, validate manifest.json against
// ../manifest.schema.json (see ci/check-manifest.ts), then copy ONNX files.

async function promoteModels(_version: string): Promise<void> {
  throw new Error("TODO: implement promoteModels");
}

void promoteModels;
