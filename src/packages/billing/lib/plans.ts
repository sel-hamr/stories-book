// Plans as admin data: drafts, publishing, migrating chosen Accounts (a price increase waits
// 30 days after the Parent is told), Credit costs per action and Credit Packs.
import { and, asc, desc, eq, inArray, isNotNull, lte, ne } from "drizzle-orm";
import { type Clock, DAY_MS } from "../../clock/index";
import type { Database } from "../../db/index";
import {
  billingAccount,
  creditCost,
  creditPack,
  plan,
  planVersion,
  subscription,
} from "../../db/schema";
import { STORY_LENGTHS, type StoryLength } from "./billing";

/** Days between telling the Parents of a price increase and moving them to the dearer version. */
export const PRICE_NOTICE_DAYS = 30;

export interface PlanVersionView {
  id: number;
  version: number;
  status: "draft" | "published";
  publishedAt: Date | null;
  priceMonthlyMinor: number;
  priceYearlyMinor: number;
  welcomeCredits: number;
  monthlyCredits: number;
  hd: boolean;
  narration: boolean;
  cleanPdf: boolean;
  childProfileCap: number;
  storyLengths: StoryLength[];
  printedBookDiscountPercent: number;
  /** A Printed Book's price before the discount and delivery. */
  printedBookPriceMinor: number;
}

/** What an Admin edits in a draft. Anything left out keeps the draft's (or latest version's) value. */
export type PlanDraft = Partial<Omit<PlanVersionView, "id" | "version" | "status" | "publishedAt">>;

export interface PlanView {
  id: string;
  name: string;
  /** Newest first. */
  versions: PlanVersionView[];
}

export type SaveDraftResult =
  /** `before` is the draft as it was, or null when this started a new draft. */
  | { kind: "saved"; before: PlanVersionView | null; version: PlanVersionView }
  | { kind: "not-found" }
  | { kind: "invalid"; field: keyof PlanDraft };

export type PublishResult = { kind: "published"; version: PlanVersionView } | { kind: "no-draft" };

/** A dearer version the Account moves to later, once told. */
export interface ScheduledMigration {
  accountId: string;
  planName: string;
  effectiveAt: Date;
  /** The price the Parent pays now and will pay, per their Subscription's period (monthly without one). */
  period: "monthly" | "yearly";
  fromMinor: number;
  toMinor: number;
  /** The Subscription's language, for telling the Parent; null without a Subscription. */
  locale: "fr" | "en" | "ar" | null;
}

export type MigrateResult =
  | { kind: "migrated"; immediate: string[]; scheduled: ScheduledMigration[] }
  | { kind: "not-published" };

export interface CreditPackView {
  id: string;
  credits: number;
  priceMinor: number;
  active: boolean;
}

export interface Plans {
  list(): Promise<PlanView[]>;
  version(id: number): Promise<PlanVersionView | null>;
  /** Creates or edits the Plan's draft, starting from its latest version. */
  saveDraft(planId: string, changes: PlanDraft): Promise<SaveDraftResult>;
  /** The draft becomes the Plan's published version: new sign-ups (Free) and purchases use it. */
  publish(planId: string): Promise<PublishResult>;
  /** How many of these Accounts a migration would move, and whether it raises their price. */
  preview(accountIds: string[], planVersionId: number): Promise<MigrationPreview>;
  /**
   * Moves the chosen Accounts of the same Plan to the version: at once, or 30 days later when its
   * price is higher (the caller tells those Parents).
   */
  migrate(accountIds: string[], planVersionId: number): Promise<MigrateResult>;
  pendingOf(accountId: string): Promise<{ planVersionId: number; effectiveAt: Date } | null>;
  /** Applies the scheduled migrations whose date has come. Returns how many. */
  applyDueMigrations(): Promise<number>;
  creditCosts(): Promise<{ action: string; credits: number }[]>;
  setCreditCost(action: string, credits: number): Promise<boolean>;
  creditPacks(): Promise<CreditPackView[]>;
  saveCreditPack(pack: CreditPackView): Promise<boolean>;
}

export interface MigrationPreview {
  affected: number;
  priceIncrease: boolean;
}

type VersionRow = typeof planVersion.$inferSelect;

const viewOf = (row: VersionRow): PlanVersionView => ({
  id: row.id,
  version: row.version,
  status: row.status,
  publishedAt: row.publishedAt,
  priceMonthlyMinor: row.priceMonthlyMinor,
  priceYearlyMinor: row.priceYearlyMinor,
  welcomeCredits: row.welcomeCredits,
  monthlyCredits: row.monthlyCredits,
  hd: row.hd,
  narration: row.narration,
  cleanPdf: row.cleanPdf,
  childProfileCap: row.childProfileCap,
  storyLengths: row.storyLengths as StoryLength[],
  printedBookDiscountPercent: row.printedBookDiscountPercent,
  printedBookPriceMinor: row.printedBookPriceMinor,
});

const COUNTS = [
  "priceMonthlyMinor",
  "priceYearlyMinor",
  "welcomeCredits",
  "monthlyCredits",
  "childProfileCap",
  "printedBookPriceMinor",
] as const;

/** The first field that can't be saved, or null. */
function invalidField(draft: PlanDraft): keyof PlanDraft | null {
  for (const field of COUNTS) {
    const value = draft[field];
    if (value !== undefined && (!Number.isInteger(value) || value < 0)) return field;
  }
  const discount = draft.printedBookDiscountPercent;
  if (discount !== undefined && (!Number.isInteger(discount) || discount < 0 || discount > 100)) {
    return "printedBookDiscountPercent";
  }
  const lengths = draft.storyLengths;
  if (
    lengths !== undefined &&
    (lengths.length === 0 || !lengths.every((length) => STORY_LENGTHS.includes(length)))
  ) {
    return "storyLengths";
  }
  return null;
}

const dearer = (from: VersionRow, to: VersionRow) =>
  to.priceMonthlyMinor > from.priceMonthlyMinor || to.priceYearlyMinor > from.priceYearlyMinor;

export function createPlans({ db, clock }: { db: Database; clock: Clock }): Plans {
  const versionsOf = (planId: string) =>
    db
      .select()
      .from(planVersion)
      .where(eq(planVersion.planId, planId))
      .orderBy(desc(planVersion.version));

  async function findVersion(id: number): Promise<VersionRow | null> {
    const [row] = await db.select().from(planVersion).where(eq(planVersion.id, id));
    return row ?? null;
  }

  /**
   * The chosen Accounts on another version of the target's Plan, with their current version and
   * Subscription (period, language) if any.
   */
  async function movable(accountIds: string[], target: VersionRow) {
    if (accountIds.length === 0) return [];
    return db
      .select({
        accountId: billingAccount.accountId,
        from: planVersion,
        period: subscription.period,
        locale: subscription.locale,
      })
      .from(billingAccount)
      .innerJoin(planVersion, eq(planVersion.id, billingAccount.planVersionId))
      .leftJoin(subscription, eq(subscription.accountId, billingAccount.accountId))
      .where(
        and(
          inArray(billingAccount.accountId, [...new Set(accountIds)]),
          eq(planVersion.planId, target.planId),
          ne(planVersion.id, target.id),
        ),
      );
  }

  /** Puts the Account on the version; a Subscription renews at that version's price. */
  async function moveNow(accountId: string, target: VersionRow) {
    await db.transaction(async (tx) => {
      await tx
        .update(billingAccount)
        .set({ planVersionId: target.id, pendingPlanVersionId: null, pendingAt: null })
        .where(eq(billingAccount.accountId, accountId));
      const [sub] = await tx
        .select({ period: subscription.period })
        .from(subscription)
        .where(eq(subscription.accountId, accountId));
      if (!sub) return;
      const amountMinor =
        sub.period === "yearly" ? target.priceYearlyMinor : target.priceMonthlyMinor;
      await tx
        .update(subscription)
        .set({ planVersionId: target.id, amountMinor })
        .where(eq(subscription.accountId, accountId));
    });
  }

  return {
    async list() {
      const plans = await db.select().from(plan).orderBy(asc(plan.id));
      return Promise.all(
        plans.map(async (row) => ({
          id: row.id,
          name: row.name,
          versions: (await versionsOf(row.id)).map(viewOf),
        })),
      );
    },

    async version(id) {
      const row = await findVersion(id);
      return row ? viewOf(row) : null;
    },

    async saveDraft(planId, changes) {
      const invalid = invalidField(changes);
      if (invalid) return { kind: "invalid", field: invalid };
      const [latest] = await versionsOf(planId);
      if (!latest) return { kind: "not-found" };
      const before = latest.status === "draft" ? viewOf(latest) : null;
      const set = Object.fromEntries(
        Object.entries(changes).filter(([, value]) => value !== undefined),
      ) as PlanDraft;
      if (latest.status === "draft") {
        const [row] = await db
          .update(planVersion)
          .set(set)
          .where(eq(planVersion.id, latest.id))
          .returning();
        return { kind: "saved", before, version: viewOf(row as VersionRow) };
      }
      const { id: _id, publishedAt: _at, ...base } = latest;
      const [row] = await db
        .insert(planVersion)
        .values({ ...base, ...set, version: latest.version + 1, status: "draft" })
        .returning();
      return { kind: "saved", before, version: viewOf(row as VersionRow) };
    },

    async publish(planId) {
      const [row] = await db
        .update(planVersion)
        .set({ status: "published", publishedAt: clock.now() })
        .where(and(eq(planVersion.planId, planId), eq(planVersion.status, "draft")))
        .returning();
      return row ? { kind: "published", version: viewOf(row) } : { kind: "no-draft" };
    },

    async preview(accountIds, planVersionId) {
      const target = await findVersion(planVersionId);
      if (!target || target.status !== "published") return { affected: 0, priceIncrease: false };
      const rows = await movable(accountIds, target);
      return { affected: rows.length, priceIncrease: rows.some((row) => dearer(row.from, target)) };
    },

    async migrate(accountIds, planVersionId) {
      const target = await findVersion(planVersionId);
      if (!target || target.status !== "published") return { kind: "not-published" };
      const immediate: string[] = [];
      const scheduled: ScheduledMigration[] = [];
      const effectiveAt = new Date(clock.now().getTime() + PRICE_NOTICE_DAYS * DAY_MS);
      const [{ name: planName } = { name: target.planId }] = await db
        .select({ name: plan.name })
        .from(plan)
        .where(eq(plan.id, target.planId));
      for (const { accountId, from, period, locale } of await movable(accountIds, target)) {
        if (!dearer(from, target)) {
          await moveNow(accountId, target);
          immediate.push(accountId);
          continue;
        }
        await db
          .update(billingAccount)
          .set({ pendingPlanVersionId: target.id, pendingAt: effectiveAt })
          .where(eq(billingAccount.accountId, accountId));
        const paid = period ?? "monthly";
        const priceOf = (version: VersionRow) =>
          paid === "yearly" ? version.priceYearlyMinor : version.priceMonthlyMinor;
        scheduled.push({
          accountId,
          planName,
          effectiveAt,
          period: paid,
          fromMinor: priceOf(from),
          toMinor: priceOf(target),
          locale,
        });
      }
      return { kind: "migrated", immediate, scheduled };
    },

    async pendingOf(accountId) {
      const [row] = await db
        .select({ id: billingAccount.pendingPlanVersionId, at: billingAccount.pendingAt })
        .from(billingAccount)
        .where(eq(billingAccount.accountId, accountId));
      return row?.id && row.at ? { planVersionId: row.id, effectiveAt: row.at } : null;
    },

    async applyDueMigrations() {
      const due = await db
        .select({ accountId: billingAccount.accountId, target: planVersion })
        .from(billingAccount)
        .innerJoin(planVersion, eq(planVersion.id, billingAccount.pendingPlanVersionId))
        .where(
          and(isNotNull(billingAccount.pendingAt), lte(billingAccount.pendingAt, clock.now())),
        );
      for (const { accountId, target } of due) await moveNow(accountId, target);
      return due.length;
    },

    creditCosts: () => db.select().from(creditCost).orderBy(asc(creditCost.action)),

    async setCreditCost(action, credits) {
      if (!Number.isInteger(credits) || credits < 0) return false;
      const updated = await db
        .update(creditCost)
        .set({ credits })
        .where(eq(creditCost.action, action))
        .returning({ action: creditCost.action });
      return updated.length > 0;
    },

    creditPacks: () => db.select().from(creditPack).orderBy(asc(creditPack.priceMinor)),

    async saveCreditPack(pack) {
      const valid =
        /^[a-z0-9-]{1,40}$/.test(pack.id) &&
        Number.isInteger(pack.credits) &&
        pack.credits > 0 &&
        Number.isInteger(pack.priceMinor) &&
        pack.priceMinor > 0;
      if (!valid) return false;
      await db
        .insert(creditPack)
        .values(pack)
        .onConflictDoUpdate({ target: creditPack.id, set: pack });
      return true;
    },
  };
}
