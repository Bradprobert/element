// Validates a manifest.json against the root manifest.schema.json. Intended
// to run in CI before promote-models.ts copies artifacts into
// ui-vision-inference/models/.
// TODO: load ../../manifest.schema.json, validate via a JSON schema library
// (e.g. ajv), exit non-zero on failure.

async function checkManifest(_manifestPath: string): Promise<void> {
  throw new Error("TODO: implement checkManifest");
}

void checkManifest;
