import { and, asc, eq, ne } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { paymentCheckout, paymentEvent } from "../../db/schema";
import type { CheckoutRequest, CheckoutSession, Payments, PaymentWebhookType } from "./payments";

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
  status: CheckoutStatus;
  createdAt: Date;
  /** Webhooks received about this checkout, oldest first, each recorded once. */
  events: RecordedPaymentEvent[];
}

export interface CheckoutsDependencies {
  db: Database;
  payments: Payments;
  clock: Clock;
}

export interface Checkouts {
  /** Starts a checkout with the provider and records it as pending. */
  start(request: CheckoutRequest): Promise<CheckoutSession>;
  find(reference: string): Promise<Checkout | null>;
  /** Verifies a webhook delivery with the provider, checks it against the checkout, records it once. */
  handleWebhook(request: Request): Promise<WebhookResult>;
}

export function createCheckouts({ db, payments, clock }: CheckoutsDependencies): Checkouts {
  return {
    async start(request) {
      const session = await payments.startCheckout(request);
      await db.insert(paymentCheckout).values({
        reference: session.reference,
        ...request,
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
      const event = payments.readWebhook(await request.text(), request.headers);
      if (!event) return { kind: "invalid-signature" };
      const [checkout] = await db
        .select({ amountMinor: paymentCheckout.amountMinor, status: paymentCheckout.status })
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
          .values({ ...event, receivedAt: clock.now() })
          .onConflictDoNothing({ target: paymentEvent.id })
          .returning({ id: paymentEvent.id });
        if (inserted.length === 0) return false;
        if (event.type === "payment.succeeded") {
          await tx
            .update(paymentCheckout)
            .set({ status: "paid" })
            .where(eq(paymentCheckout.reference, event.reference));
        } else if (event.type === "payment.failed") {
          // A late failure never undoes a successful payment.
          await tx
            .update(paymentCheckout)
            .set({ status: "failed" })
            .where(
              and(
                eq(paymentCheckout.reference, event.reference),
                ne(paymentCheckout.status, "paid"),
              ),
            );
        }
        return true;
      });
      return recorded ? { kind: "processed" } : { kind: "duplicate" };
    },
  };
}
