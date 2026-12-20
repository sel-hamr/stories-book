import { describe, expect, it } from "vitest";
import { mockPaymentsEnabled, mockPaymentsFromEnv, paymentsFromEnv } from "../index";

const checkout = {
  accountId: "account-1",
  item: "pro-monthly",
  amountMinor: 9900,
  returnUrl: "/billing",
};

describe("payments mode: PAYMENTS_MODE=mock, never in production", () => {
  it("PAYMENTS_MODE=mock sends checkouts to the mock checkout page", async () => {
    const env = { PAYMENTS_MODE: "mock", NODE_ENV: "development" };
    expect(mockPaymentsEnabled(env)).toBe(true);
    const session = await paymentsFromEnv(env).startCheckout(checkout);
    expect(session.checkoutUrl).toBe(`/dev/checkout/${session.reference}`);
  });

  it("refuses mock mode in production", () => {
    const env = { PAYMENTS_MODE: "mock", NODE_ENV: "production" };
    expect(mockPaymentsEnabled(env)).toBe(false);
    expect(() => paymentsFromEnv(env)).toThrow("Mock payments are refused in production");
    expect(() => mockPaymentsFromEnv(env)).toThrow("Mock payments are refused in production");
  });

  it("without mock mode there is no mock checkout and no provider yet", async () => {
    const env = { NODE_ENV: "development" };
    expect(mockPaymentsEnabled(env)).toBe(false);
    expect(() => mockPaymentsFromEnv(env)).toThrow("PAYMENTS_MODE=mock");
    await expect(paymentsFromEnv(env).startCheckout(checkout)).rejects.toThrow(
      "No payment provider is configured",
    );
  });
});
