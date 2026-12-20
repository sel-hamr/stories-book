import { createMockPayments, type MockPayments } from "./mock-payments";
import { notConfiguredPayments } from "./not-configured";
import type { Payments } from "./payments";

type PaymentsEnv = Partial<
  Record<"PAYMENTS_MODE" | "PAYMENTS_WEBHOOK_SECRET" | "NODE_ENV", string>
>;

// Mock webhooks never leave the developer's machine, so mock mode works with no secret set.
const MOCK_DEFAULT_SECRET = "mock-payments-development-secret";

/** Mock payments run only with PAYMENTS_MODE=mock, and never in production whatever the env says. */
export function mockPaymentsEnabled(env: PaymentsEnv = process.env): boolean {
  return env.PAYMENTS_MODE === "mock" && env.NODE_ENV !== "production";
}

/** The mock provider, for the mock checkout page. Throws unless mock mode is enabled. */
export function mockPaymentsFromEnv(env: PaymentsEnv = process.env): MockPayments {
  if (env.PAYMENTS_MODE === "mock" && env.NODE_ENV === "production") {
    throw new Error("Mock payments are refused in production. Unset PAYMENTS_MODE.");
  }
  if (!mockPaymentsEnabled(env)) {
    throw new Error("The mock checkout needs PAYMENTS_MODE=mock (development only).");
  }
  return createMockPayments({
    webhookSecret: env.PAYMENTS_WEBHOOK_SECRET || MOCK_DEFAULT_SECRET,
  });
}

/**
 * The app's Payments provider: the mock with PAYMENTS_MODE=mock (refused in production),
 * otherwise the real provider, which does not exist yet.
 */
export function paymentsFromEnv(env: PaymentsEnv = process.env): Payments {
  return env.PAYMENTS_MODE === "mock" ? mockPaymentsFromEnv(env) : notConfiguredPayments;
}
