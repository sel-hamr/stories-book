// The whole Drizzle schema. drizzle-kit reads this file to generate migrations (see drizzle.config.ts).
import {
  boolean,
  date,
  doublePrecision,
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

// Better Auth tables (identity package). The JS property names are the field names Better Auth
// expects; the SQL names are snake_case. `auth_user` holds one row per Account; `auth_account`
// links an Account to its sign-in methods (password, Google).

export const authUser = pgTable("auth_user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  /** Better Auth's two-factor plugin: TOTP is set up and verified. */
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  /** An Admin runs the business through the admin panel. */
  admin: boolean("admin").notNull().default(false),
  /** A banned Account can't sign in; nothing it owns is deleted. */
  banned: boolean("banned").notNull().default(false),
});

/** Better Auth's two-factor plugin: one TOTP secret and backup codes per Account. */
export const authTwoFactor = pgTable(
  "auth_two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (table) => [
    index("auth_two_factor_user_id_idx").on(table.userId),
    index("auth_two_factor_secret_idx").on(table.secret),
  ],
);

export const authSession = pgTable(
  "auth_session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    /** The session was opened through a second factor (TOTP or a backup code). */
    twoFactorVerified: boolean("two_factor_verified").notNull().default(false),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
  },
  (table) => [index("auth_session_user_id_idx").on(table.userId)],
);

export const authAccount = pgTable(
  "auth_account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("auth_account_user_id_idx").on(table.userId)],
);

export const authVerification = pgTable(
  "auth_verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("auth_verification_identifier_idx").on(table.identifier)],
);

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
    /** How the Parent pays: card (Payzone or the mock). Bank transfer and YouCan Pay come later. */
    method: text("method", { enum: ["card"] })
      .notNull()
      .default("card"),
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
  method: text("method", { enum: ["card"] }).notNull(),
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

// Children package: a Child Profile belongs to one Account and goes with it.

export const childProfile = pgTable(
  "child_profile",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    birthDate: date("birth_date", { mode: "string" }).notNull(),
    preferences: text("preferences").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("child_profile_account_id_idx").on(table.accountId)],
);

// Stories package. Every Story belongs to a Series (a lone Story is a Series with one Chapter).
// A Story's starring children keep their first name, the uploaded photo (deleted right after the
// Avatar is derived) and the Avatar. Pages fill in as generation goes: text first, then images.

export const storySeries = pgTable("story_series", {
  id: text("id").primaryKey(),
  accountId: text("account_id")
    .notNull()
    .references(() => authUser.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export const story = pgTable(
  "story",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    seriesId: text("series_id")
      .notNull()
      .references(() => storySeries.id, { onDelete: "cascade" }),
    chapter: integer("chapter").notNull(),
    /** How the Parent started it: from a Theme, their prompt, or their own text to paginate. */
    mode: text("mode", { enum: ["theme", "prompt", "own-text"] }).notNull(),
    /** The Theme's id in `theme` mode. */
    theme: text("theme"),
    /** The prompt, the Parent's own text, or what happens next in a Chapter. Empty for a Theme. */
    prompt: text("prompt").notNull(),
    /** Up to 3 characters described in text only, with no Avatar. */
    secondaryCharacters: text("secondary_characters").array().notNull().default([]),
    /** HD illustrations, when the Plan allowed it at creation. */
    hd: boolean("hd").notNull().default(false),
    length: text("length", { enum: ["short", "medium", "long"] }).notNull(),
    readingLevel: text("reading_level", { enum: ["3-5", "6-8", "9-12"] }).notNull(),
    illustrationStyle: text("illustration_style").notNull(),
    tone: text("tone").notNull(),
    language: text("language", { enum: ["fr", "en", "ar"] }).notNull(),
    status: text("status", { enum: ["queued", "generating", "ready", "failed"] }).notNull(),
    title: text("title"),
    credits: integer("credits").notNull(),
    spendId: text("spend_id").notNull(),
    /** AI cost of the generation in USD, summed over every call that reported one. */
    costUsd: doublePrecision("cost_usd").notNull().default(0),
    failure: text("failure"),
    /** While set and in the future, one runner owns the generation; others leave it alone. */
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    /** Which runner holds the lease: only it may write the generation's progress and outcome. */
    leaseToken: text("lease_token"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    index("story_account_id_idx").on(table.accountId),
    uniqueIndex("story_series_chapter_idx").on(table.seriesId, table.chapter),
  ],
);

export const storyChild = pgTable(
  "story_child",
  {
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** Null once the Child Profile is deleted: the Story keeps the name it was written with. */
    childProfileId: text("child_profile_id").references(() => childProfile.id, {
      onDelete: "set null",
    }),
    firstName: text("first_name").notNull(),
    age: integer("age").notNull(),
    preferences: text("preferences").notNull(),
    photoKey: text("photo_key"),
    /** Shared by the Chapters that inherit it; its file goes with the last row naming it. */
    avatarKey: text("avatar_key"),
  },
  (table) => [primaryKey({ columns: [table.storyId, table.position] })],
);

export const storyPage = pgTable(
  "story_page",
  {
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    text: text("text").notNull(),
    illustration: text("illustration").notNull(),
    imageKey: text("image_key"),
  },
  (table) => [primaryKey({ columns: [table.storyId, table.number] })],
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
