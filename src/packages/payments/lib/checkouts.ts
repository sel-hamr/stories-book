import { and, asc, eq, ne } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { paymentCheckout, paymentEvent } from "../../db/schema";
import type { Locale } from "../../i18n/index";
import type {
  CheckoutRequest,
  CheckoutSession,
  Payments,
  PaymentWebhookEvent,
  PaymentWebhookType,
} from "./payments";

export const CHECKOUT_STATUSES = ["pending", "paid", "failed"] as const;

export type CheckoutStatus = (typeof CHECKOUT_STATUSES)[number];

/**
 * What the webhook handler did with a delivery. Only "processed" changes anything.
 * - duplicate: this delivery was already recorded.
 * - invalid-signature: not verified as the provider's (or not a webhook at all).
 * - unknown-checkout: about no checkout of ours.
 * - amount-mismatch: the amount is not the checkout's.
 * - renewal-before-payment: a renewal for a checkout that is not paid.
 */
export type WebhookResult =
  | { kind: "processed" }
  | { kind: "duplicate" }
  | { kind: "invalid-signature" }
  | { kind: "unknown-checkout" }
  | { kind: "amount-mismatch"; expectedMinor: number; receivedMinor: number }
  | { kind: "renewal-before-payment" };

export interface RecordedPaymentEvent {
  id: string;
  type: PaymentWebhookType;
  amountMinor: number;
  receivedAt: Date;
}

export interface Checkout extends CheckoutRequest {
  reference: string;
  locale: Locale;
  method: "card";
  status: CheckoutStatus;
  /** The provider's handle to charge the card again, once paid. */
  chargeToken: string | null;
  createdAt: Date;
  /** Webhooks received about this checkout, oldest first, each recorded once. */
  events: RecordedPaymentEvent[];
}

/** A database transaction: what a payment's effect runs in, with the event it follows. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Applies a newly recorded event (grant Pro, add Pack Credits…) in the transaction that records
 * it, so a replay never applies it twice and a crash never records it unapplied. May return work
 * to run once the transaction commits (emails).
 */
export type OnPaymentEvent = (
  event: PaymentWebhookEvent,
  checkout: Checkout,
  tx: Transaction,
) => Promise<(() => Promise<void>) | undefined>;

export interface CheckoutsDependencies {
  db: Database;
  payments: Payments;
  clock: Clock;
  onEvent?: OnPaymentEvent;
}

export interface Checkouts {
  /** Starts a checkout with the provider and records it as pending. */
  start(request: CheckoutRequest): Promise<CheckoutSession>;
  find(reference: string): Promise<Checkout | null>;
  /** Verifies a webhook delivery with the provider, checks it against the checkout, records it once. */
  handleWebhook(request: Request): Promise<WebhookResult>;
  /** Checks an event the provider answered directly (a renewal charge) and records it once. */
  record(event: PaymentWebhookEvent): Promise<WebhookResult>;
}

export function createCheckouts(dependencies: CheckoutsDependencies): Checkouts {
  const { db, payments, clock, onEvent } = dependencies;

  async function record(event: PaymentWebhookEvent): Promise<WebhookResult> {
    const [checkout] = await db
      .select()
      .from(paymentCheckout)
      .where(eq(paymentCheckout.reference, event.reference));
    if (!checkout) return { kind: "unknown-checkout" };
    if (event.amountMinor !== checkout.amountMinor) {
      return {
        kind: "amount-mismatch",
        expectedMinor: checkout.amountMinor,
        receivedMinor: event.amountMinor,
      };
    }
    const isRenewal = event.type === "renewal.succeeded" || event.type === "renewal.failed";
    if (isRenewal && checkout.status !== "paid") return { kind: "renewal-before-payment" };

    const recorded = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(paymentEvent)
        .values({
          id: event.id,
          type: event.type,
          reference: event.reference,
          amountMinor: event.amountMinor,
          receivedAt: clock.now(),
        })
        .onConflictDoNothing({ target: paymentEvent.id })
        .returning({ id: paymentEvent.id });
      if (inserted.length === 0) return null;
      if (event.type === "payment.succeeded") {
        // Only the first success applies the purchase: a second one (another transaction id
        // for the same checkout) is recorded but grants nothing again.
        const paid = await tx
          .update(paymentCheckout)
          .set({ status: "paid", chargeToken: event.chargeToken ?? checkout.chargeToken })
          .where(
            and(eq(paymentCheckout.reference, event.reference), ne(paymentCheckout.status, "paid")),
          )
          .returning({ reference: paymentCheckout.reference });
        if (paid.length === 0) return undefined;
      } else if (event.type === "payment.failed") {
        // A late failure never undoes a successful payment.
        await tx
          .update(paymentCheckout)
          .set({ status: "failed" })
          .where(
            and(eq(paymentCheckout.reference, event.reference), ne(paymentCheckout.status, "paid")),
          );
      }
      return onEvent?.(event, { ...checkout, events: [] }, tx);
    });
    if (recorded === null) return { kind: "duplicate" };
    await recorded?.();
    return { kind: "processed" };
  }

  return {
    record,

    async start(request) {
      const session = await payments.startCheckout(request);
      await db.insert(paymentCheckout).values({
        reference: session.reference,
        ...request,
        locale: request.locale ?? "fr",
        method: "card",
        status: "pending",
        createdAt: clock.now(),
      });
      return session;
    },

    async find(reference) {
      const [row] = await db
        .select()
        .from(paymentCheckout)
        .where(eq(paymentCheckout.reference, reference));
      if (!row) return null;
      const events = await db
        .select({
          id: paymentEvent.id,
          type: paymentEvent.type,
          amountMinor: paymentEvent.amountMinor,
          receivedAt: paymentEvent.receivedAt,
        })
        .from(paymentEvent)
        .where(eq(paymentEvent.reference, reference))
        .orderBy(asc(paymentEvent.receivedAt), asc(paymentEvent.id));
      return { ...row, events };
    },

    async handleWebhook(request) {
      const event = await payments.readWebhook(await request.text(), request.headers);
      return event ? record(event) : { kind: "invalid-signature" };
    },
  };
}
