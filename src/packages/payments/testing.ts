// Test-only entry point: a Payments fake that emits signed webhooks on demand. Never import from app or lib code.
export type { FakePayments } from "./lib/fake-payments";
export { createFakePayments } from "./lib/fake-payments";
export type { SignedWebhook } from "./lib/webhook-signature";
