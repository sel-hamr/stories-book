import type { Payments } from "./payments";

/**
 * Payments when no provider is set up (no PAYZONE_* credentials, no mock mode): every checkout
 * fails loudly and every webhook is rejected.
 */
export const notConfiguredPayments: Payments = {
  startCheckout() {
    return Promise.reject(
      new Error(
        "No payment provider is configured. Set PAYZONE_ORIGINATOR and PAYZONE_PASSWORD " +
          "(or PAYMENTS_MODE=mock in development).",
      ),
    );
  },
  async readWebhook() {
    return null;
  },
  chargeAgain() {
    return Promise.reject(new Error("No payment provider is configured."));
  },
};
