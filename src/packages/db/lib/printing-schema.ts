// The printing package's tables, re-exported by schema.ts (which drizzle-kit reads).
import { boolean, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { authUser } from "./auth-schema";

export const PRINTED_BOOK_STATUSES = [
  "pending-payment",
  "paid",
  "deposit-paid",
  "printing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

/**
 * A Printed Book order: one book of one or more Chapters of a Series, priced when ordered (the Plan
 * Version's book price minus its discount, plus delivery), paid in full online or cash on delivery
 * after an online deposit. The Chapters' ids and the first title are copied: the order outlives a
 * deleted Story. The address goes with the Account.
 */
export const printedBook = pgTable(
  "printed_book",
  {
    /** The order number the Parent and the Admin see, e.g. `PB-4F7K2Q`. */
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    seriesId: text("series_id").notNull(),
    storyIds: text("story_ids").array().notNull(),
    title: text("title").notNull(),
    /** full: paid online before printing; cod: a deposit online, the rest in cash on delivery. */
    payment: text("payment", { enum: ["full", "cod"] }).notNull(),
    status: text("status", { enum: PRINTED_BOOK_STATUSES }).notNull(),
    /** The Parent's UI language when ordering: the order's emails speak it. */
    locale: text("locale", { enum: ["fr", "en", "ar"] }).notNull(),
    bookMinor: integer("book_minor").notNull(),
    discountPercent: integer("discount_percent").notNull(),
    deliveryMinor: integer("delivery_minor").notNull(),
    totalMinor: integer("total_minor").notNull(),
    /** What is paid online: the total, or the deposit for cash on delivery. */
    dueOnlineMinor: integer("due_online_minor").notNull(),
    /** The checkout that paid it online. */
    paidReference: text("paid_reference"),
    recipient: text("recipient").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    cashCollectedAt: timestamp("cash_collected_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    /** Cancelled because the Parent refused the parcel: the deposit is kept. */
    parcelRefused: boolean("parcel_refused").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    statusChangedAt: timestamp("status_changed_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("printed_book_account_id_idx").on(table.accountId),
    index("printed_book_status_idx").on(table.status),
  ],
);
