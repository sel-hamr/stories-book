// Dev login entry point: the seeded test Accounts and the switch that turns the box on (never in production).
export type { TestAccount, TestAccountRole } from "./lib/dev-login";
export { devLoginEnabled, listTestAccounts, seedTestAccounts } from "./lib/dev-login";
