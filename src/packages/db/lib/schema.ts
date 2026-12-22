// The whole Drizzle schema. drizzle-kit reads this file to generate migrations (see drizzle.config.ts).
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Rows of the `example` package: the copy-me sample of a module backed by Postgres. */
export const exampleNote = pgTable("example_note", {
  id: serial("id").primaryKey(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export {
  authAccount,
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
} from "./auth-schema";
export {
  childProfile,
  story,
  storyChild,
  storyNarration,
  storyPage,
  storySeries,
} from "./story-schema";

import { authUser } from "./auth-schema";
import { PAYMENT_METHODS } from "./payment-schema";
import { story } from "./story-schema";

export { type PublicName, publicReport, publicSeries } from "./library-schema";
export {
  PAYMENT_METHODS,
  paymentCheckout,
  paymentEvent,
  paymentTransfer,
} from "./payment-schema";
export { PRINTED_BOOK_STATUSES, printedBook } from "./printing-schema";

// Billing package. Plans are data: each Plan has numbered Plan Versions (draft, then published);
// an Account sits on one Plan Version until migrated. Credits are a ledger of signed entries in two
// buckets (plan, pack); a debit and its refund share a spend id.

export const plan = pgTable("plan", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

export const planVersion = pgTable(
  "plan_version",
  {
    id: serial("id").primaryKey(),
    planId: text("plan_id")
      .notNull()
      .references(() => plan.id),
    version: integer("version").notNull(),
    status: text("status", { enum: ["draft", "published"] }).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    priceMonthlyMinor: integer("price_monthly_minor").notNull(),
    priceYearlyMinor: integer("price_yearly_minor").notNull(),
    welcomeCredits: integer("welcome_credits").notNull(),
    monthlyCredits: integer("monthly_credits").notNull(),
    hd: boolean("hd").notNull(),
    narration: boolean("narration").notNull(),
    cleanPdf: boolean("clean_pdf").notNull(),
    childProfileCap: integer("child_profile_cap").notNull(),
    storyLengths: text("story_lengths").array().notNull(),
    printedBookDiscountPercent: integer("printed_book_discount_percent").notNull(),
    /** A Printed Book's price before the discount and delivery, MAD centimes. */
    printedBookPriceMinor: integer("printed_book_price_minor").notNull().default(24900),
  },
  (table) => [uniqueIndex("plan_version_plan_id_version_idx").on(table.planId, table.version)],
);

/** Credits each action costs: story-short, story-medium, story-long, narration. */
export const creditCost = pgTable("credit_cost", {
  action: text("action").primaryKey(),
  credits: integer("credits").notNull(),
});

export const creditPack = pgTable("credit_pack", {
  id: text("id").primaryKey(),
  credits: integer("credits").notNull(),
  priceMinor: integer("price_minor").notNull(),
  active: boolean("active").notNull().default(true),
});

export const billingAccount = pgTable("billing_account", {
  accountId: text("account_id")
    .primaryKey()
    .references(() => authUser.id, { onDelete: "cascade" }),
  planVersionId: integer("plan_version_id")
    .notNull()
    .references(() => planVersion.id),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull(),
  /** A migration to a dearer Plan Version waits 30 days after the Parent is told. */
  pendingPlanVersionId: integer("pending_plan_version_id").references(() => planVersion.id),
  pendingAt: timestamp("pending_at", { withTimezone: true }),
});

/**
 * An Account's live Subscription: its paid months counted from the anchor (the billing date), the
 * monthly Plan Credit grants given so far, and the renewal state. Deleted on downgrade to Free.
 */
export const subscription = pgTable("subscription", {
  accountId: text("account_id")
    .primaryKey()
    .references(() => authUser.id, { onDelete: "cascade" }),
  planVersionId: integer("plan_version_id")
    .notNull()
    .references(() => planVersion.id),
  period: text("period", { enum: ["monthly", "yearly"] }).notNull(),
  /** card renews automatically; transfer and youcanpay are prepaid periods. */
  method: text("method", { enum: PAYMENT_METHODS }).notNull(),
  /** The language of the Subscription's emails: the Parent's UI language when they paid. */
  locale: text("locale", { enum: ["fr", "en", "ar"] }).notNull(),
  /** The Checkout whose card is charged again at each renewal. */
  reference: text("reference").notNull(),
  amountMinor: integer("amount_minor").notNull(),
  anchorAt: timestamp("anchor_at", { withTimezone: true }).notNull(),
  monthsPaid: integer("months_paid").notNull(),
  creditMonths: integer("credit_months").notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  /** Charges tried for the renewal now due; back to 0 once a renewal is paid. */
  renewalAttempts: integer("renewal_attempts").notNull().default(0),
  failedRenewals: integer("failed_renewals").notNull().default(0),
  /** A prepaid period's reminder was sent for this many paid months (7 days before expiry). */
  remindedMonths: integer("reminded_months").notNull().default(0),
  /** Set while the Account is banned: no renewal, no monthly Credits. */
  suspended: boolean("suspended").notNull().default(false),
});

/** An Admin's departure from one Account's Plan Version: only the features it sets. */
export const billingOverride = pgTable("billing_override", {
  accountId: text("account_id")
    .primaryKey()
    .references(() => authUser.id, { onDelete: "cascade" }),
  features: jsonb("features").notNull(),
  reason: text("reason").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const creditEntry = pgTable(
  "credit_entry",
  {
    id: serial("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["grant", "debit", "refund", "forfeit"] }).notNull(),
    bucket: text("bucket", { enum: ["plan", "pack"] }).notNull(),
    /** Signed: grants and refunds add, debits and forfeits subtract. */
    credits: integer("credits").notNull(),
    reason: text("reason").notNull(),
    spendId: text("spend_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("credit_entry_account_id_idx").on(table.accountId),
    uniqueIndex("credit_entry_spend_idx").on(table.spendId, table.kind, table.bucket),
  ],
);

/**
 * Consents are CNDP evidence: never edited, kept forever, so no foreign key to the Account.
 * `details` holds what the Parent was shown (provider, country, child).
 */
export const consent = pgTable(
  "consent",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    type: text("type", { enum: ["personalisation", "transfer-abroad", "publishing"] }).notNull(),
    details: jsonb("details").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("consent_account_id_idx").on(table.accountId)],
);

/**
 * Admin-managed lists a Parent picks from: Themes, Illustration Styles and Tones. Labels are in
 * FR/EN/AR; `prompt` is what the AI is told (a Theme's premise, a Style's or Tone's English name).
 * Never deleted, only retired, since Stories keep the ids they were made with.
 */
export const catalogueItem = pgTable(
  "catalogue_item",
  {
    kind: text("kind", { enum: ["theme", "style", "tone"] }).notNull(),
    id: text("id").notNull(),
    labels: jsonb("labels").notNull(),
    prompt: text("prompt").notNull(),
    active: boolean("active").notNull().default(true),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.kind, table.id] })],
);

/** Every admin action, never deleted: no foreign keys, it outlives the Accounts it names. */
export const auditEntry = pgTable(
  "audit_entry",
  {
    id: serial("id").primaryKey(),
    actorId: text("actor_id").notNull(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").notNull(),
    target: text("target").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("audit_entry_created_at_idx").on(table.createdAt)],
);

/** In-app notifications shown to the Parent until read. */
export const notification = pgTable(
  "notification",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["story-ready", "story-failed"] }).notNull(),
    storyId: text("story_id").references(() => story.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (table) => [index("notification_account_id_idx").on(table.accountId)],
);
