export interface CheckoutRequest {
  accountId: string;
  /** What is being bought, e.g. a Plan Version or a Credit Pack id. */
  item: string;
  /** Amount in MAD centimes. */
  amountMinor: number;
  /** Where the provider sends the Parent back after checkout. */
  returnUrl: string;
}

export interface CheckoutSession {
  /** Our reference for this payment, echoed back in every webhook about it. */
  reference: string;
  /** Where to send the Parent to pay. */
  checkoutUrl: string;
}

/** Payments adapter: starts checkouts. Results come back later as provider webhooks. */
export interface Payments {
  startCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
}

export type PaymentWebhookType =
  "payment.succeeded" | "payment.failed" | "renewal.succeeded" | "renewal.failed";

/** The normalised content of a provider webhook. */
export interface PaymentWebhookEvent {
  /** Unique per webhook delivery; handlers use it for idempotency. */
  id: string;
  type: PaymentWebhookType;
  reference: string;
  amountMinor: number;
}
