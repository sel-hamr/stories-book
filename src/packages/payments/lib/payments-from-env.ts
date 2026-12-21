import { createMockPayments, type MockPayments } from "./mock-payments";
import { notConfiguredPayments } from "./not-configured";
import type { Payments } from "./payments";
import { createPayzonePayments } from "./payzone";

type PaymentsEnv = Partial<
  Record<
    | "PAYMENTS_MODE"
    | "PAYMENTS_WEBHOOK_SECRET"
    | "NODE_ENV"
    | "PAYZONE_ORIGINATOR"
    | "PAYZONE_PASSWORD"
    | "PAYZONE_URL"
    | "BETTER_AUTH_URL",
    string
  >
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
 * The app's Payments provider: the mock with PAYMENTS_MODE=mock (refused in production), else
 * Payzone when its credentials are set, else none (every checkout fails, every webhook refused).
 */
export function paymentsFromEnv(env: PaymentsEnv = process.env): Payments {
  if (env.PAYMENTS_MODE === "mock") return mockPaymentsFromEnv(env);
  const { PAYZONE_ORIGINATOR: originator, PAYZONE_PASSWORD: password } = env;
  if (!originator || !password) return notConfiguredPayments;
  const appUrl = env.BETTER_AUTH_URL;
  if (!appUrl) throw new Error("BETTER_AUTH_URL must be set: Payzone calls the app back there.");
  return createPayzonePayments({
    originator,
    password,
    appUrl,
    baseUrl: env.PAYZONE_URL || undefined,
  });
}
