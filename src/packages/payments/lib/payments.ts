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

/**
 * Payments adapter, one per provider (mock now; Payzone and YouCan Pay later). It starts
 * checkouts; results come back later as provider webhooks, which it verifies and normalises.
 */
export interface Payments {
  startCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  /** The event in a webhook delivery, or null when its signature or shape is not the provider's. */
  readWebhook(body: string, headers: Headers): PaymentWebhookEvent | null;
}

export const PAYMENT_WEBHOOK_TYPES = [
  "payment.succeeded",
  "payment.failed",
  "renewal.succeeded",
  "renewal.failed",
] as const;

export type PaymentWebhookType = (typeof PAYMENT_WEBHOOK_TYPES)[number];

function isPaymentWebhookType(value: unknown): value is PaymentWebhookType {
  return PAYMENT_WEBHOOK_TYPES.includes(value as PaymentWebhookType);
}

/** The normalised content of a provider webhook. */
export interface PaymentWebhookEvent {
  /** Unique per webhook delivery; handlers use it for idempotency. */
  id: string;
  type: PaymentWebhookType;
  reference: string;
  amountMinor: number;
}

/** Parses a JSON webhook body into an event, or null when it is not one. */
export function parseWebhookEvent(body: string): PaymentWebhookEvent | null {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const { id, type, reference, amountMinor } = value as Record<string, unknown>;
  const valid =
    typeof id === "string" &&
    id.length > 0 &&
    isPaymentWebhookType(type) &&
    typeof reference === "string" &&
    Number.isInteger(amountMinor);
  return valid ? { id, type, reference, amountMinor: amountMinor as number } : null;
}
