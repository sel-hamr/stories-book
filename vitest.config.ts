import { defineConfig } from "vitest/config";

// Every domain test migrates a fresh in-memory Postgres (PGlite) in beforeEach. Under a full
// parallel run (`npm run check`) that setup alone can pass the 10 s default, so allow 30 s.
export default defineConfig({
  test: { hookTimeout: 30_000 },
});
