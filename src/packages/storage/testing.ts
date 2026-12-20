// Test-only entry point: an in-memory Storage that records deletions. Never import from app or lib code.
export type { FakeStorage } from "./lib/fake-storage";
export { createFakeStorage } from "./lib/fake-storage";
