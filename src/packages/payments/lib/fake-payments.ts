import type { CheckoutRequest, CheckoutSession, Payments, PaymentWebhookType } from "./payments";
import { readSignedWebhook, type SignedWebhook, signedEvent } from "./webhook-signature";

export interface FakePayments extends Payments {
  /** Every checkout started, oldest first. */
  readonly checkouts: readonly (CheckoutRequest & CheckoutSession)[];
  /**
   * A signed webhook for a started checkout, ready to post to the webhook handler. Its amount
   * is the checkout's unless `amountMinor` says otherwise.
   */
  webhook(
    type: PaymentWebhookType,
    reference: string,
    options?: { amountMinor?: number },
  ): SignedWebhook;
}

export function createFakePayments(options: { webhookSecret: string }): FakePayments {
  const checkouts: (CheckoutRequest & CheckoutSession)[] = [];
  let deliveries = 0;
  return {
    checkouts,
    async startCheckout(request) {
      const reference = `fake-pay-${checkouts.length + 1}`;
      const session = { reference, checkoutUrl: `https://payments.test/checkout/${reference}` };
      checkouts.push({ ...request, ...session });
      return session;
    },
    readWebhook(body, headers) {
      return readSignedWebhook(body, headers, options.webhookSecret);
    },
    webhook(type, reference, overrides = {}) {
      const checkout = checkouts.find((entry) => entry.reference === reference);
      if (!checkout) throw new Error(`No fake checkout with reference ${reference}`);
      deliveries += 1;
      const event = {
        id: `fake-event-${deliveries}`,
        type,
        reference,
        amountMinor: overrides.amountMinor ?? checkout.amountMinor,
      };
      return signedEvent(event, options.webhookSecret);
    },
  };
}
