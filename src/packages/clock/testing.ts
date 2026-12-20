// Test-only entry point: a fixed, advanceable Clock. Never import from app or lib code.
export type { Duration, FakeClock } from "./lib/fake-clock";
export { createFakeClock } from "./lib/fake-clock";
