import type {
  CheckoutRequest,
  CheckoutSession,
  Payments,
  PaymentWebhookEvent,
  PaymentWebhookType,
} from "./payments";
import { readSignedWebhook, signWebhookBody } from "./webhook-signature";

export interface SignedWebhook {
  /** Raw JSON body of a PaymentWebhookEvent, as a provider would post it. */
  body: string;
  signature: string;
}

export interface FakePayments extends Payments {
  /** Every checkout started, oldest first. */
  readonly checkouts: readonly (CheckoutRequest & CheckoutSession)[];
  /** A signed webhook for a started checkout, ready to hand to the webhook handler. */
  webhook(type: PaymentWebhookType, reference: string): SignedWebhook;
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
    webhook(type, reference) {
      const checkout = checkouts.find((entry) => entry.reference === reference);
      if (!checkout) throw new Error(`No fake checkout with reference ${reference}`);
      deliveries += 1;
      const event: PaymentWebhookEvent = {
        id: `fake-event-${deliveries}`,
        type,
        reference,
        amountMinor: checkout.amountMinor,
      };
      const body = JSON.stringify(event);
      return { body, signature: signWebhookBody(body, options.webhookSecret) };
    },
  };
}
