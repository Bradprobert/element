// TODO: configure vitest (test dir, coverage) once src/ is implemented.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
  },
});
