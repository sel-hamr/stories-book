import type { Payments } from "./payments";

/**
 * Production Payments until a real provider exists. Payzone card payments arrive with
 * ticket #20 and YouCan Pay with ticket #21; until then every checkout fails loudly and
 * every webhook is rejected.
 */
export const notConfiguredPayments: Payments = {
  startCheckout() {
    return Promise.reject(
      new Error(
        "No payment provider is configured. Payzone card payments are built in ticket #20 " +
          "(YouCan Pay in ticket #21).",
      ),
    );
  },
  readWebhook() {
    return null;
  },
};
