import { randomInt } from "node:crypto";
import { and, asc, eq, ne } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { paymentCheckout, paymentEvent, paymentTransfer } from "../../db/schema";
import type { Locale } from "../../i18n/index";
import type {
  CheckoutRequest,
  CheckoutSession,
  PaymentMethod,
  Payments,
  PaymentWebhookEvent,
  PaymentWebhookType,
  ProviderMethod,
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
  method: PaymentMethod;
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
  /** The card provider (Payzone or the mock). */
  payments: Payments;
  /** The YouCan Pay provider, when set up. */
  youcanpay?: Payments | null;
  clock: Clock;
  onEvent?: OnPaymentEvent;
}

export interface RecordOptions {
  method?: PaymentMethod;
  alsoApply?: (tx: Transaction) => Promise<void>;
}

export interface Checkouts {
  /**
   * Starts a checkout with the method's provider (default card) and records it as pending. A bank
   * transfer has no provider: its reference is ours (`SB-4F7K2`) and its page is the Parent's
   * transfer page, where they find the RIB and upload the receipt.
   */
  start(request: CheckoutRequest, method?: PaymentMethod): Promise<CheckoutSession>;
  find(reference: string): Promise<Checkout | null>;
  /**
   * Verifies a webhook delivery with the method's provider (default card), checks it against the
   * checkout, records it once. A checkout paid another way is unknown to that provider.
   */
  handleWebhook(request: Request, method?: ProviderMethod): Promise<WebhookResult>;
  /**
   * Checks an event (a renewal charge the provider answered directly, a transfer an Admin
   * decided) and records it once. `method` refuses it unless the checkout is paid that way;
   * `alsoApply` runs in the transaction that records it, only if it is new.
   */
  record(event: PaymentWebhookEvent, options?: RecordOptions): Promise<WebhookResult>;
}

export function createCheckouts(dependencies: CheckoutsDependencies): Checkouts {
  const { db, payments, youcanpay, clock, onEvent } = dependencies;
  const providerFor = (method: ProviderMethod) => (method === "youcanpay" ? youcanpay : payments);

  async function record(
    event: PaymentWebhookEvent,
    { method, alsoApply }: RecordOptions = {},
  ): Promise<WebhookResult> {
    const [checkout] = await db
      .select()
      .from(paymentCheckout)
      .where(eq(paymentCheckout.reference, event.reference));
    if (!checkout || (method && checkout.method !== method)) return { kind: "unknown-checkout" };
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
      await alsoApply?.(tx);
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

  // A fresh reference until one is free: 32^5 of them, so a clash is rare and simply retried.
  async function startTransfer(
    values: Omit<typeof paymentCheckout.$inferInsert, "reference">,
  ): Promise<CheckoutSession> {
    for (;;) {
      const reference = transferReference();
      const created = await db.transaction(async (tx) => {
        const inserted = await tx
          .insert(paymentCheckout)
          .values({ ...values, reference })
          .onConflictDoNothing({ target: paymentCheckout.reference })
          .returning({ reference: paymentCheckout.reference });
        if (inserted.length === 0) return false;
        await tx.insert(paymentTransfer).values({ reference });
        return true;
      });
      if (created) return { reference, checkoutUrl: transferPageUrl(reference) };
    }
  }

  return {
    record,

    async start({ parentIp, ...request }, method = "card") {
      const values = {
        ...request,
        locale: request.locale ?? "fr",
        method,
        status: "pending" as const,
        createdAt: clock.now(),
      };
      if (method === "transfer") return startTransfer(values);
      const provider = providerFor(method);
      if (!provider) throw new Error(`No ${method} provider is configured.`);
      const session = await provider.startCheckout({ ...request, parentIp });
      await db.insert(paymentCheckout).values({ reference: session.reference, ...values });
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

    async handleWebhook(request, method = "card") {
      const provider = providerFor(method);
      if (!provider) return { kind: "invalid-signature" };
      const event = await provider.readWebhook(await request.text(), request.headers);
      return event ? record(event, { method }) : { kind: "invalid-signature" };
    },
  };
}

// No 0/O, 1/I: the Parent copies it by hand into the transfer label.
const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A bank transfer reference, e.g. `SB-4F7K2`. */
function transferReference(): string {
  let code = "";
  for (let at = 0; at < 5; at += 1)
    code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  return `SB-${code}`;
}

/** The Parent's page for one bank transfer: RIB, reference, amount and the receipt upload. */
export function transferPageUrl(reference: string): string {
  return `/account/transfer/${encodeURIComponent(reference)}`;
}
