// Test-only entry point: a fresh migrated database per test. Never import from app or lib code.
export type { TestDatabase } from "./lib/test-database";
export { createTestDatabase } from "./lib/test-database";
