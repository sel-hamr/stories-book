// Test-only entry point: the AI fake that records requests. The dev mock (AI_MODE=mock) is separate: see aiFromEnv.
export type { AiCall, AiStep, FakeAi, FakeAiOptions } from "./lib/fake-ai";
export { createFakeAi, FAKE_AUDIO, FAKE_IMAGE } from "./lib/fake-ai";
