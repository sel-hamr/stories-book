import type { SubscriptionMethod } from "../../billing/index";
import { PAYMENT_METHODS } from "../../db/schema";
import type { Locale } from "../../i18n/index";

/** How a Parent pays: card (renews), bank transfer or YouCan Pay (prepaid periods, one-off). */
export type PaymentMethod = SubscriptionMethod;
/** The methods paid through a provider and its webhooks; a bank transfer has none. */
export type ProviderMethod = Exclude<PaymentMethod, "transfer">;
export { PAYMENT_METHODS };

export interface CheckoutRequest {
  accountId: string;
  /** What is being bought, e.g. a Plan Version or a Credit Pack id. */
  item: string;
  /** Amount in MAD centimes. */
  amountMinor: number;
  /** Where the provider sends the Parent back after checkout. */
  returnUrl: string;
  /** The Parent's UI language: later emails about this payment speak it. Default French. */
  locale?: Locale;
  /** The Parent's IP address, which YouCan Pay asks for. */
  parentIp?: string;
}

/** A charge of the card saved by a paid checkout, e.g. a Subscription renewal. */
export interface ChargeAgainRequest {
  reference: string;
  /** The provider's handle for the card, from the checkout's first successful payment. */
  chargeToken: string | null;
  amountMinor: number;
}

export interface CheckoutSession {
  /** Our reference for this payment, echoed back in every webhook about it. */
  reference: string;
  /** Where to send the Parent to pay. */
  checkoutUrl: string;
}

/**
 * Payments adapter, one per provider (mock, Payzone, YouCan Pay, bank transfer). It starts
 * checkouts; results come back later as provider webhooks, which it verifies and normalises.
 */
export interface Payments {
  startCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  /**
   * The event in a webhook delivery, or null when it is not verified as the provider's (bad
   * signature, unknown payment) or not a webhook at all.
   */
  readWebhook(body: string, headers: Headers): Promise<PaymentWebhookEvent | null>;
  /**
   * Charges the card again (a renewal). Returns the renewal event when the provider answers at
   * once, or null when its outcome comes later as a webhook.
   */
  chargeAgain(request: ChargeAgainRequest): Promise<PaymentWebhookEvent | null>;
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
  /** On a successful payment: the provider's handle to charge the same card again. */
  chargeToken?: string;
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
  const { id, type, reference, amountMinor, chargeToken } = value as Record<string, unknown>;
  const valid =
    typeof id === "string" &&
    id.length > 0 &&
    isPaymentWebhookType(type) &&
    typeof reference === "string" &&
    Number.isInteger(amountMinor) &&
    (chargeToken === undefined || typeof chargeToken === "string");
  if (!valid) return null;
  const event: PaymentWebhookEvent = { id, type, reference, amountMinor: amountMinor as number };
  return typeof chargeToken === "string" ? { ...event, chargeToken } : event;
}
