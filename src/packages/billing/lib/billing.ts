import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import {
  billingAccount,
  billingOverride,
  creditCost,
  creditEntry,
  creditPack,
  plan,
  planVersion,
} from "../../db/schema";

export const STORY_LENGTHS = ["short", "medium", "long"] as const;
export type StoryLength = (typeof STORY_LENGTHS)[number];

export type CreditBucket = "plan" | "pack";

/** What an action costs is admin data; these are the actions that have a price. */
export type CreditAction = `story-${StoryLength}` | "narration";

/** "What can this Account do now?" Plan Version features with the Account's Overrides applied. */
export interface Entitlements {
  plan: { id: string; name: string; version: number };
  hd: boolean;
  narration: boolean;
  cleanPdf: boolean;
  childProfileCap: number;
  storyLengths: StoryLength[];
  printedBookDiscountPercent: number;
}

/** The features an Override may change. Only the ones it sets depart from the Plan Version. */
export type OverrideFeatures = Partial<Omit<Entitlements, "plan">>;

export interface Balance {
  plan: number;
  pack: number;
  total: number;
}

export type SpendResult =
  | { kind: "spent"; spendId: string; fromPlan: number; fromPack: number; balance: Balance }
  | { kind: "insufficient"; balance: Balance };

/** What a Plan Version costs and grants, for selling it. */
export interface PlanVersionPrice {
  id: number;
  planId: string;
  priceMonthlyMinor: number;
  priceYearlyMinor: number;
  monthlyCredits: number;
  childProfileCap: number;
}

export interface CreditPackOffer {
  id: string;
  credits: number;
  priceMinor: number;
}

export interface BillingDependencies {
  db: Database;
  clock: Clock;
}

export interface Billing {
  /** Puts a new Account on the current Free Plan Version with its welcome Credits. Runs once. */
  enroll(accountId: string): Promise<void>;
  entitlements(accountId: string): Promise<Entitlements>;
  balance(accountId: string): Promise<Balance>;
  /** Credits the given actions cost, from the admin-set prices. */
  costOf(actions: readonly CreditAction[]): Promise<number>;
  /** Takes Plan Credits first, then Pack Credits. Nothing is taken when the balance is short. */
  spend(accountId: string, credits: number, reason: string): Promise<SpendResult>;
  /**
   * Returns a spend to the buckets it came from. A second refund of the same spend does nothing:
   * false then.
   */
  refund(spendId: string, reason: string): Promise<boolean>;
  /** Pack Credits (a Credit Pack or an Admin gift): never reset. */
  grantPackCredits(accountId: string, credits: number, reason: string): Promise<void>;
  /** Replaces the Account's Override. An empty one removes it. */
  setOverride(accountId: string, features: OverrideFeatures, reason: string): Promise<void>;
  /** The Account's Override, or null when it follows its Plan Version. */
  override(accountId: string): Promise<{ features: OverrideFeatures; reason: string } | null>;
  /** Whether a spend was refunded. */
  refunded(spendId: string): Promise<boolean>;
  /** The Plan's latest published Plan Version. */
  publishedVersion(planId: string): Promise<PlanVersionPrice>;
  planVersion(id: number): Promise<PlanVersionPrice>;
  /** The Credit Packs on sale. */
  creditPacks(): Promise<CreditPackOffer[]>;
  /**
   * What a Printed Book costs this Account before delivery: its Plan Version's book price and the
   * Plan's discount (with Overrides).
   */
  printedBookPrice(accountId: string): Promise<{ bookMinor: number; discountPercent: number }>;
  /** Puts the Account on another Plan Version. Credits are untouched. */
  moveToPlanVersion(accountId: string, planVersionId: number): Promise<void>;
  /**
   * Forfeits the Plan Credits left, then grants `credits` new ones: Plan Credits never roll over.
   * Pack Credits are untouched. With 0, it only forfeits.
   */
  resetPlanCredits(accountId: string, credits: number, reason: string): Promise<void>;
}

const FREE_PLAN_ID = "free";

const PRICE_COLUMNS = {
  id: planVersion.id,
  planId: planVersion.planId,
  priceMonthlyMinor: planVersion.priceMonthlyMinor,
  priceYearlyMinor: planVersion.priceYearlyMinor,
  monthlyCredits: planVersion.monthlyCredits,
  childProfileCap: planVersion.childProfileCap,
};

export function createBilling({ db, clock }: BillingDependencies): Billing {
  type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

  async function bucketTotals(tx: Database | Tx, accountId: string): Promise<Balance> {
    const rows = await tx
      .select({
        bucket: creditEntry.bucket,
        credits: sql<number>`sum(${creditEntry.credits})::int`,
      })
      .from(creditEntry)
      .where(eq(creditEntry.accountId, accountId))
      .groupBy(creditEntry.bucket);
    const of = (bucket: CreditBucket) => rows.find((row) => row.bucket === bucket)?.credits ?? 0;
    return { plan: of("plan"), pack: of("pack"), total: of("plan") + of("pack") };
  }

  // Serialises every ledger change of one Account, so two spends never both pass the check.
  async function lockAccount(tx: Tx, accountId: string): Promise<void> {
    const [row] = await tx
      .select({ accountId: billingAccount.accountId })
      .from(billingAccount)
      .where(eq(billingAccount.accountId, accountId))
      .for("update");
    if (!row) throw new Error(`Account ${accountId} is not enrolled in billing`);
  }

  return {
    async enroll(accountId) {
      await db.transaction(async (tx) => {
        const [free] = await tx
          .select({ id: planVersion.id, welcomeCredits: planVersion.welcomeCredits })
          .from(planVersion)
          .where(and(eq(planVersion.planId, FREE_PLAN_ID), eq(planVersion.status, "published")))
          .orderBy(desc(planVersion.version))
          .limit(1);
        if (!free) throw new Error("No published Free Plan Version");
        const now = clock.now();
        const enrolled = await tx
          .insert(billingAccount)
          .values({ accountId, planVersionId: free.id, enrolledAt: now })
          .onConflictDoNothing()
          .returning({ accountId: billingAccount.accountId });
        if (enrolled.length === 0 || free.welcomeCredits === 0) return;
        await tx.insert(creditEntry).values({
          accountId,
          kind: "grant",
          bucket: "plan",
          credits: free.welcomeCredits,
          reason: "welcome",
          createdAt: now,
        });
      });
    },

    async entitlements(accountId) {
      const [row] = await db
        .select({ version: planVersion, plan, override: billingOverride.features })
        .from(billingAccount)
        .innerJoin(planVersion, eq(planVersion.id, billingAccount.planVersionId))
        .innerJoin(plan, eq(plan.id, planVersion.planId))
        .leftJoin(billingOverride, eq(billingOverride.accountId, billingAccount.accountId))
        .where(eq(billingAccount.accountId, accountId));
      if (!row) throw new Error(`Account ${accountId} is not enrolled in billing`);
      const { version } = row;
      return {
        plan: { id: row.plan.id, name: row.plan.name, version: version.version },
        hd: version.hd,
        narration: version.narration,
        cleanPdf: version.cleanPdf,
        childProfileCap: version.childProfileCap,
        storyLengths: version.storyLengths as StoryLength[],
        printedBookDiscountPercent: version.printedBookDiscountPercent,
        ...((row.override ?? {}) as OverrideFeatures),
      };
    },

    balance: (accountId) => bucketTotals(db, accountId),

    async costOf(actions) {
      const prices = await db.select().from(creditCost);
      return actions.reduce((total, action) => {
        const price = prices.find((row) => row.action === action);
        if (!price) throw new Error(`No Credit cost for ${action}`);
        return total + price.credits;
      }, 0);
    },

    spend(accountId, credits, reason) {
      if (!Number.isInteger(credits) || credits <= 0) {
        throw new Error("A spend takes a positive whole number of Credits");
      }
      return db.transaction(async (tx): Promise<SpendResult> => {
        await lockAccount(tx, accountId);
        const before = await bucketTotals(tx, accountId);
        if (before.total < credits) return { kind: "insufficient", balance: before };
        const fromPlan = Math.min(before.plan, credits);
        const fromPack = credits - fromPlan;
        const spendId = crypto.randomUUID();
        const entry = {
          accountId,
          kind: "debit" as const,
          reason,
          spendId,
          createdAt: clock.now(),
        };
        await tx
          .insert(creditEntry)
          .values([
            ...(fromPlan > 0 ? [{ ...entry, bucket: "plan" as const, credits: -fromPlan }] : []),
            ...(fromPack > 0 ? [{ ...entry, bucket: "pack" as const, credits: -fromPack }] : []),
          ]);
        const balance = { plan: before.plan - fromPlan, pack: before.pack - fromPack, total: 0 };
        balance.total = balance.plan + balance.pack;
        return { kind: "spent", spendId, fromPlan, fromPack, balance };
      });
    },

    refund(spendId, reason) {
      return db.transaction(async (tx) => {
        const debits = await tx
          .select()
          .from(creditEntry)
          .where(and(eq(creditEntry.spendId, spendId), eq(creditEntry.kind, "debit")));
        const [first] = debits;
        if (!first) throw new Error(`No spend ${spendId}`);
        await lockAccount(tx, first.accountId);
        const refunded = await tx
          .insert(creditEntry)
          .values(
            debits.map((debit) => ({
              accountId: debit.accountId,
              kind: "refund" as const,
              bucket: debit.bucket,
              credits: -debit.credits,
              reason,
              spendId,
              createdAt: clock.now(),
            })),
          )
          .onConflictDoNothing()
          .returning({ id: creditEntry.id });
        return refunded.length > 0;
      });
    },

    async grantPackCredits(accountId, credits, reason) {
      if (!Number.isInteger(credits) || credits <= 0) {
        throw new Error("A grant takes a positive whole number of Credits");
      }
      await db.transaction(async (tx) => {
        await lockAccount(tx, accountId);
        await tx.insert(creditEntry).values({
          accountId,
          kind: "grant",
          bucket: "pack",
          credits,
          reason,
          createdAt: clock.now(),
        });
      });
    },

    async publishedVersion(planId) {
      const [row] = await db
        .select(PRICE_COLUMNS)
        .from(planVersion)
        .where(and(eq(planVersion.planId, planId), eq(planVersion.status, "published")))
        .orderBy(desc(planVersion.version))
        .limit(1);
      if (!row) throw new Error(`No published Plan Version of ${planId}`);
      return row;
    },

    async planVersion(id) {
      const [row] = await db.select(PRICE_COLUMNS).from(planVersion).where(eq(planVersion.id, id));
      if (!row) throw new Error(`No Plan Version ${id}`);
      return row;
    },

    creditPacks: () =>
      db
        .select({
          id: creditPack.id,
          credits: creditPack.credits,
          priceMinor: creditPack.priceMinor,
        })
        .from(creditPack)
        .where(eq(creditPack.active, true))
        .orderBy(asc(creditPack.priceMinor)),

    async printedBookPrice(accountId) {
      const [row] = await db
        .select({
          bookMinor: planVersion.printedBookPriceMinor,
          discountPercent: planVersion.printedBookDiscountPercent,
          override: billingOverride.features,
        })
        .from(billingAccount)
        .innerJoin(planVersion, eq(planVersion.id, billingAccount.planVersionId))
        .leftJoin(billingOverride, eq(billingOverride.accountId, billingAccount.accountId))
        .where(eq(billingAccount.accountId, accountId));
      if (!row) throw new Error(`Account ${accountId} is not enrolled in billing`);
      const override = (row.override ?? {}) as OverrideFeatures;
      const discountPercent = override.printedBookDiscountPercent ?? row.discountPercent;
      return { bookMinor: row.bookMinor, discountPercent };
    },

    async moveToPlanVersion(accountId, planVersionId) {
      const moved = await db
        .update(billingAccount)
        .set({ planVersionId })
        .where(eq(billingAccount.accountId, accountId))
        .returning({ accountId: billingAccount.accountId });
      if (moved.length === 0) throw new Error(`Account ${accountId} is not enrolled in billing`);
    },

    async resetPlanCredits(accountId, credits, reason) {
      if (!Number.isInteger(credits) || credits < 0) {
        throw new Error("A reset grants a whole, non-negative number of Credits");
      }
      await db.transaction(async (tx) => {
        await lockAccount(tx, accountId);
        const { plan: left } = await bucketTotals(tx, accountId);
        const entry = { accountId, bucket: "plan" as const, reason, createdAt: clock.now() };
        const entries = [
          ...(left > 0 ? [{ ...entry, kind: "forfeit" as const, credits: -left }] : []),
          ...(credits > 0 ? [{ ...entry, kind: "grant" as const, credits }] : []),
        ];
        if (entries.length > 0) await tx.insert(creditEntry).values(entries);
      });
    },

    async override(accountId) {
      const [row] = await db
        .select({ features: billingOverride.features, reason: billingOverride.reason })
        .from(billingOverride)
        .where(eq(billingOverride.accountId, accountId));
      return row ? { features: row.features as OverrideFeatures, reason: row.reason } : null;
    },

    async refunded(spendId) {
      const [row] = await db
        .select({ id: creditEntry.id })
        .from(creditEntry)
        .where(and(eq(creditEntry.spendId, spendId), eq(creditEntry.kind, "refund")))
        .limit(1);
      return row !== undefined;
    },

    async setOverride(accountId, features, reason) {
      const set = Object.fromEntries(
        Object.entries(features).filter(([, value]) => value !== undefined),
      );
      if (Object.keys(set).length === 0) {
        await db.delete(billingOverride).where(eq(billingOverride.accountId, accountId));
        return;
      }
      if (!reason.trim()) throw new Error("An Override needs a reason");
      const values = { accountId, features: set, reason, updatedAt: clock.now() };
      await db
        .insert(billingOverride)
        .values(values)
        .onConflictDoUpdate({ target: billingOverride.accountId, set: values });
    },
  };
}
