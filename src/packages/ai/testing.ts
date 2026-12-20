// Test-only entry point: the AI fake. It exists only in tests (no AI mock mode in the app).
export type { AiCall, AiStep, FakeAi, FakeAiOptions } from "./lib/fake-ai";
export { createFakeAi, FAKE_IMAGE } from "./lib/fake-ai";
