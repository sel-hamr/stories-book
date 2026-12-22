// The payments package's tables, re-exported by schema.ts (which drizzle-kit reads).
import { date, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * How a Parent pays: card (Payzone, renews), YouCan Pay or bank transfer (prepaid, one payment at
 * a time). The one list every module derives its payment method type from.
 */
export const PAYMENT_METHODS = ["card", "youcanpay", "transfer"] as const;

// Payments package. A checkout is one payment started with the Payments provider; its events are
// the provider webhooks received about it, keyed by the provider's event id so a redelivery is
// recorded once. No foreign key to the Account: accounting records outlive a deleted Account.

export const paymentCheckout = pgTable(
  "payment_checkout",
  {
    reference: text("reference").primaryKey(),
    accountId: text("account_id").notNull(),
    item: text("item").notNull(),
    amountMinor: integer("amount_minor").notNull(),
    returnUrl: text("return_url").notNull(),
    /** How the Parent pays: card (Payzone or the mock), bank transfer, or YouCan Pay (prepaid). */
    method: text("method", { enum: PAYMENT_METHODS }).notNull().default("card"),
    /** The Parent's UI language when paying: later emails about this payment speak it. */
    locale: text("locale", { enum: ["fr", "en", "ar"] })
      .notNull()
      .default("fr"),
    status: text("status", { enum: ["pending", "paid", "failed"] }).notNull(),
    /** The provider's handle for charging the same card again (Payzone: the first transaction id). */
    chargeToken: text("charge_token"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("payment_checkout_account_id_idx").on(table.accountId)],
);

export const paymentEvent = pgTable(
  "payment_event",
  {
    id: text("id").primaryKey(),
    reference: text("reference")
      .notNull()
      .references(() => paymentCheckout.reference),
    type: text("type", {
      enum: ["payment.succeeded", "payment.failed", "renewal.succeeded", "renewal.failed"],
    }).notNull(),
    amountMinor: integer("amount_minor").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("payment_event_reference_idx").on(table.reference)],
);

/**
 * A bank transfer Checkout's receipt and the Admin's decision. The receipt file is private and
 * deleted 90 days after the decision; the row (reference, amounts) stays for accounting.
 */
export const paymentTransfer = pgTable(
  "payment_transfer",
  {
    reference: text("reference")
      .primaryKey()
      .references(() => paymentCheckout.reference),
    receiptKey: text("receipt_key"),
    receiptType: text("receipt_type"),
    /** What the Parent says they sent, optional. */
    declaredAmountMinor: integer("declared_amount_minor"),
    declaredPaidOn: date("declared_paid_on", { mode: "string" }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    receiptDeletedAt: timestamp("receipt_deleted_at", { withTimezone: true }),
  },
  (table) => [index("payment_transfer_submitted_at_idx").on(table.submittedAt)],
);
