import type {
  CheckoutSession,
  Payments,
  PaymentWebhookEvent,
  PaymentWebhookType,
} from "./payments";
import { readSignedWebhook, signedEvent } from "./webhook-signature";

/** The buttons on the mock checkout page. */
export const MOCK_CHECKOUT_ACTIONS = [
  "pay-success",
  "pay-fail",
  "trigger-renewal",
  "renewal-fail",
] as const;

export type MockCheckoutAction = (typeof MOCK_CHECKOUT_ACTIONS)[number];

/** True for the value of a mock checkout button, e.g. from a submitted form. */
export function isMockCheckoutAction(value: unknown): value is MockCheckoutAction {
  return MOCK_CHECKOUT_ACTIONS.includes(value as MockCheckoutAction);
}

const WEBHOOK_TYPE: Record<MockCheckoutAction, PaymentWebhookType> = {
  "pay-success": "payment.succeeded",
  "pay-fail": "payment.failed",
  "trigger-renewal": "renewal.succeeded",
  "renewal-fail": "renewal.failed",
};

export interface MockPayments extends Payments {
  /**
   * The signed webhook delivery a real provider would post for this button, aimed at the
   * webhook route `url`. Each call is a new delivery with its own event id.
   */
  webhookRequest(
    action: MockCheckoutAction,
    checkout: { reference: string; amountMinor: number },
    url: string,
  ): Request;
}

/**
 * Development Payments provider (PAYMENTS_MODE=mock): checkouts open the mock checkout page
 * `/dev/checkout/<reference>`, whose buttons post signed webhooks to the real webhook route.
 */
export function createMockPayments(options: { webhookSecret: string }): MockPayments {
  return {
    async startCheckout(): Promise<CheckoutSession> {
      const reference = `mock_${crypto.randomUUID()}`;
      return { reference, checkoutUrl: `/dev/checkout/${reference}` };
    },
    async readWebhook(body, headers) {
      return readSignedWebhook(body, headers, options.webhookSecret);
    },
    // The mock checkout page's Trigger renewal and Renewal fail buttons report the outcome.
    async chargeAgain() {
      return null;
    },
    webhookRequest(action, checkout, url) {
      const event: PaymentWebhookEvent = {
        id: `mock_evt_${crypto.randomUUID()}`,
        type: WEBHOOK_TYPE[action],
        reference: checkout.reference,
        amountMinor: checkout.amountMinor,
      };
      const { body, headers } = signedEvent(event, options.webhookSecret);
      return new Request(url, { method: "POST", headers, body });
    },
  };
}
