// Test-only entry point: an Email fake that collects sent messages. Never import from app or lib code.
export type { FakeEmail } from "./lib/fake-email";
export { createFakeEmail } from "./lib/fake-email";
