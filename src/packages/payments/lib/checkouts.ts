import { and, asc, eq, ne } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { paymentCheckout, paymentEvent } from "../../db/schema";
import type { CheckoutRequest, CheckoutSession, Payments, PaymentWebhookType } from "./payments";

export type CheckoutStatus = "pending" | "paid" | "failed";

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
  /**
   * The webhook route: verifies the delivery with the provider, then records its event once.
   * 401 when unverified, 404 for an unknown checkout, 200 otherwise (also for a duplicate).
   */
  handleWebhook(request: Request): Promise<Response>;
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
      if (!event) return Response.json({ error: "invalid webhook" }, { status: 401 });
      const [checkout] = await db
        .select({ reference: paymentCheckout.reference })
        .from(paymentCheckout)
        .where(eq(paymentCheckout.reference, event.reference));
      if (!checkout) return Response.json({ error: "unknown checkout" }, { status: 404 });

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
      return Response.json(recorded ? { received: true } : { received: true, duplicate: true });
    },
  };
}
