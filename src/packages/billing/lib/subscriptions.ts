import { and, count, eq, gt, lt, sql } from "drizzle-orm";
import { type Clock, DAY_MS } from "../../clock/index";
import type { Database } from "../../db/index";
import { type PAYMENT_METHODS, plan, planVersion, subscription } from "../../db/schema";
import type { Locale } from "../../i18n/index";
import { createBilling } from "./billing";
import { addMonths, monthsElapsed } from "./months";

export type SubscriptionPeriod = "monthly" | "yearly";
/** cancelled: at period end as asked; unpaid: card renewal failed; expired: prepaid period not renewed. */
export type DowngradeReason = "cancelled" | "unpaid" | "expired";
/** card renews automatically; transfer and youcanpay are prepaid periods, renewed by paying again. */
export type SubscriptionMethod = (typeof PAYMENT_METHODS)[number];

/** Whether a period paid this way is prepaid: never charged again, paid again by the Parent. */
export const isPrepaidMethod = (method: SubscriptionMethod): boolean => method !== "card";

/** Days after the billing date when a failed card renewal is charged again: 3 retries. */
export const RENEWAL_RETRY_DAYS = [2, 4, 6] as const;
/** Days of grace after the billing date before an unpaid renewal downgrades to Free. */
export const RENEWAL_GRACE_DAYS = 7;
/** Days before a prepaid period ends when the Parent is reminded to pay the next one. */
export const PREPAID_REMINDER_DAYS = 7;

/** The charge on the billing date, then the retries. */
const RENEWAL_CHARGES = 1 + RENEWAL_RETRY_DAYS.length;
const PERIOD_MONTHS: Record<SubscriptionPeriod, number> = { monthly: 1, yearly: 12 };

export interface ActivateInput {
  accountId: string;
  planVersionId: number;
  period: SubscriptionPeriod;
  /** The paid Checkout: renewals charge its card again. */
  reference: string;
  amountMinor: number;
  locale: Locale;
  /** Default card. */
  method?: SubscriptionMethod;
}

/** An Account's Subscription as the Parent sees it. */
export interface Subscription {
  accountId: string;
  planName: string;
  planVersionId: number;
  period: SubscriptionPeriod;
  method: SubscriptionMethod;
  /** Prepaid (transfer, YouCan Pay): never charged, ends at `paidUntil` unless paid again. */
  prepaid: boolean;
  reference: string;
  amountMinor: number;
  locale: Locale;
  /** End of the paid period: the renewal (billing) date. */
  paidUntil: Date;
  /** Pro ends at `paidUntil` instead of renewing. */
  cancelAtPeriodEnd: boolean;
  /** Set while a card renewal is unpaid: charges tried, failures reported, when Pro ends without one. */
  renewal: { attempts: number; failures: number; graceEndsAt: Date } | null;
}

/** What the renewal sweep must do now for one Subscription. */
export type DueWork =
  | { kind: "charge"; subscription: Subscription; attempt: number }
  | { kind: "downgrade"; subscription: Subscription; reason: DowngradeReason }
  | { kind: "remind"; subscription: Subscription };

/** A failed renewal charge as counted: what the Parent is told. */
export interface RenewalFailure {
  failures: number;
  /** Charges still to come before the downgrade. */
  retriesLeft: number;
  graceEndsAt: Date;
}

export interface Subscriptions {
  of(accountId: string): Promise<Subscription | null>;
  ofReference(reference: string): Promise<Subscription | null>;
  /**
   * Upgrade: the Account is on the Plan Version now, with its Plan Credits. False (and nothing
   * changes) when it already has a Subscription.
   */
  activate(input: ActivateInput): Promise<boolean>;
  /**
   * A prepaid period was paid again: one more period from the current end, with its Plan Credits
   * as each month starts. False when the Account has no prepaid Subscription.
   */
  extend(accountId: string, period: SubscriptionPeriod): Promise<boolean>;
  /**
   * Claims the reminder of the prepaid period now ending, before it is sent. False when it was
   * claimed already: then it must not be sent again.
   */
  claimReminder(accountId: string): Promise<boolean>;
  /**
   * A renewal charge was paid: one more period, and the Plan Credits of the month that started.
   * Ignored (false) unless a renewal is due and a charge for it is unanswered.
   */
  renewed(accountId: string): Promise<boolean>;
  /** A renewal charge failed. Ignored (null) unless a renewal is due and a charge is unanswered. */
  renewalFailed(accountId: string): Promise<RenewalFailure | null>;
  /**
   * Claims the renewal charge number `attempt` (0 first) before it is sent to the provider.
   * False when another run claimed it already: then it must not be sent.
   */
  claimCharge(accountId: string, attempt: number): Promise<boolean>;
  /** Cancel (or undo a cancel): Pro stays until the end of the paid period, nothing is refunded. */
  setCancelAtPeriodEnd(accountId: string, cancel: boolean): Promise<boolean>;
  /** Grants the monthly Plan Credits whose billing date has passed (no rollover). */
  resetDueCredits(): Promise<number>;
  /** Renewal charges, prepaid reminders and downgrades due now. */
  due(): Promise<DueWork[]>;
  /**
   * Back to Free: Plan Credits forfeited, Pack Credits kept, Child Profiles above the cap
   * read-only, Stories untouched. False when the Account had no Subscription left to end.
   */
  downgrade(accountId: string, reason: DowngradeReason): Promise<boolean>;
  /** Accounts with a live Subscription (renewing, cancelled until period end, or in grace). */
  activeCount(): Promise<number>;
  /**
   * A ban suspends the Subscription: no renewal charge, no monthly Credits, no downgrade, until
   * it is lifted. False when the Account has no Subscription.
   */
  setSuspended(accountId: string, suspended: boolean): Promise<boolean>;
}

export function createSubscriptions({ db, clock }: { db: Database; clock: Clock }): Subscriptions {
  const billing = createBilling({ db, clock });

  async function rows(where?: ReturnType<typeof eq>) {
    const query = db
      .select({
        row: subscription,
        planName: plan.name,
        monthlyCredits: planVersion.monthlyCredits,
      })
      .from(subscription)
      .innerJoin(planVersion, eq(planVersion.id, subscription.planVersionId))
      .innerJoin(plan, eq(plan.id, planVersion.planId));
    return where ? query.where(where) : query;
  }

  type Row = Awaited<ReturnType<typeof rows>>[number];

  function view({ row, planName }: Row): Subscription {
    const paidUntil = addMonths(row.anchorAt, row.monthsPaid);
    const prepaid = isPrepaidMethod(row.method);
    const unpaid = paidUntil <= clock.now() && !row.cancelAtPeriodEnd && !prepaid;
    return {
      accountId: row.accountId,
      planName,
      planVersionId: row.planVersionId,
      period: row.period,
      method: row.method,
      prepaid,
      reference: row.reference,
      amountMinor: row.amountMinor,
      locale: row.locale,
      paidUntil,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
      renewal: unpaid
        ? {
            attempts: row.renewalAttempts,
            failures: row.failedRenewals,
            graceEndsAt: new Date(paidUntil.getTime() + RENEWAL_GRACE_DAYS * DAY_MS),
          }
        : null,
    };
  }

  async function one(accountId: string): Promise<Row | null> {
    const [row] = await rows(eq(subscription.accountId, accountId));
    return row ?? null;
  }

  // Grants the Plan Credits of the current billing month if not given yet, within the paid period.
  // Claiming the month first means two sweeps never grant it twice.
  async function catchUpCredits({ row, monthlyCredits }: Row): Promise<boolean> {
    const month = Math.min(monthsElapsed(row.anchorAt, clock.now()), row.monthsPaid - 1);
    if (month < row.creditMonths) return false;
    return db.transaction(async (tx) => {
      const claimed = await tx
        .update(subscription)
        .set({ creditMonths: month + 1 })
        .where(
          and(
            eq(subscription.accountId, row.accountId),
            eq(subscription.creditMonths, row.creditMonths),
          ),
        )
        .returning({ accountId: subscription.accountId });
      if (claimed.length === 0) return false;
      await createBilling({ db: tx, clock }).resetPlanCredits(
        row.accountId,
        monthlyCredits,
        `plan-month:${month + 1}`,
      );
      return true;
    });
  }

  return {
    async of(accountId) {
      const row = await one(accountId);
      return row ? view(row) : null;
    },

    async ofReference(reference) {
      const [row] = await rows(eq(subscription.reference, reference));
      return row ? view(row) : null;
    },

    async activate(input) {
      const version = await billing.planVersion(input.planVersionId);
      if (version.planId === "free") throw new Error("Free is not a Subscription");
      const values = {
        ...input,
        method: input.method ?? "card",
        anchorAt: clock.now(),
        monthsPaid: PERIOD_MONTHS[input.period],
        creditMonths: 1,
        cancelAtPeriodEnd: false,
        renewalAttempts: 0,
        failedRenewals: 0,
      };
      return db.transaction(async (tx) => {
        const created = await tx
          .insert(subscription)
          .values(values)
          .onConflictDoNothing({ target: subscription.accountId })
          .returning({ accountId: subscription.accountId });
        if (created.length === 0) return false;
        const txBilling = createBilling({ db: tx, clock });
        await txBilling.moveToPlanVersion(input.accountId, input.planVersionId);
        await txBilling.resetPlanCredits(input.accountId, version.monthlyCredits, "plan-month:1");
        return true;
      });
    },

    async extend(accountId, period) {
      const found = await one(accountId);
      if (!found || !isPrepaidMethod(found.row.method)) return false;
      const monthsPaid = found.row.monthsPaid + PERIOD_MONTHS[period];
      // Adds to the months paid in SQL: two payments applied at once each add their period.
      await db
        .update(subscription)
        .set({ monthsPaid: sql`${subscription.monthsPaid} + ${PERIOD_MONTHS[period]}` })
        .where(eq(subscription.accountId, accountId));
      await catchUpCredits({ ...found, row: { ...found.row, monthsPaid } });
      return true;
    },

    async claimReminder(accountId) {
      const claimed = await db
        .update(subscription)
        .set({ remindedMonths: subscription.monthsPaid })
        .where(
          and(
            eq(subscription.accountId, accountId),
            lt(subscription.remindedMonths, subscription.monthsPaid),
          ),
        )
        .returning({ accountId: subscription.accountId });
      return claimed.length > 0;
    },

    async renewed(accountId) {
      const found = await one(accountId);
      if (!found || !view(found).renewal) return false;
      const monthsPaid = found.row.monthsPaid + PERIOD_MONTHS[found.row.period];
      // Only for this period, and only while a charge is unanswered: a replay or a stray
      // success never adds a second period.
      const paid = await db
        .update(subscription)
        .set({ monthsPaid, renewalAttempts: 0, failedRenewals: 0 })
        .where(
          and(
            eq(subscription.accountId, accountId),
            eq(subscription.monthsPaid, found.row.monthsPaid),
            gt(subscription.renewalAttempts, subscription.failedRenewals),
          ),
        )
        .returning({ accountId: subscription.accountId });
      if (paid.length === 0) return false;
      await catchUpCredits({ ...found, row: { ...found.row, monthsPaid } });
      return true;
    },

    async renewalFailed(accountId) {
      const found = await one(accountId);
      const renewal = found && view(found).renewal;
      if (!renewal) return null;
      const [counted] = await db
        .update(subscription)
        .set({ failedRenewals: sql`${subscription.failedRenewals} + 1` })
        .where(
          and(
            eq(subscription.accountId, accountId),
            gt(subscription.renewalAttempts, subscription.failedRenewals),
          ),
        )
        .returning({ failures: subscription.failedRenewals });
      if (!counted) return null;
      return {
        failures: counted.failures,
        retriesLeft: Math.max(0, RENEWAL_CHARGES - counted.failures),
        graceEndsAt: renewal.graceEndsAt,
      };
    },

    async claimCharge(accountId, attempt) {
      const claimed = await db
        .update(subscription)
        .set({ renewalAttempts: attempt + 1 })
        .where(
          and(eq(subscription.accountId, accountId), eq(subscription.renewalAttempts, attempt)),
        )
        .returning({ accountId: subscription.accountId });
      return claimed.length > 0;
    },

    async setCancelAtPeriodEnd(accountId, cancel) {
      const updated = await db
        .update(subscription)
        .set({ cancelAtPeriodEnd: cancel })
        .where(eq(subscription.accountId, accountId))
        .returning({ accountId: subscription.accountId });
      return updated.length > 0;
    },

    async resetDueCredits() {
      let reset = 0;
      for (const row of await rows()) {
        if (!row.row.suspended && (await catchUpCredits(row))) reset += 1;
      }
      return reset;
    },

    async due() {
      const now = clock.now().getTime();
      const work: DueWork[] = [];
      for (const row of await rows()) {
        if (row.row.suspended) continue;
        const current = view(row);
        const paidUntil = current.paidUntil.getTime();
        if (current.prepaid && paidUntil > now) {
          const remindAt = paidUntil - PREPAID_REMINDER_DAYS * DAY_MS;
          const reminded = row.row.remindedMonths >= row.row.monthsPaid;
          if (now >= remindAt && !reminded && !current.cancelAtPeriodEnd) {
            work.push({ kind: "remind", subscription: current });
          }
          continue;
        }
        if (paidUntil > now) continue;
        if (current.cancelAtPeriodEnd) {
          work.push({ kind: "downgrade", subscription: current, reason: "cancelled" });
        } else if (current.prepaid) {
          work.push({ kind: "downgrade", subscription: current, reason: "expired" });
        } else if (now >= paidUntil + RENEWAL_GRACE_DAYS * DAY_MS) {
          work.push({ kind: "downgrade", subscription: current, reason: "unpaid" });
        } else {
          // A retry follows only once the charge before it has failed.
          const { renewalAttempts: attempt, failedRenewals } = row.row;
          const offset = attempt === 0 ? 0 : RENEWAL_RETRY_DAYS[attempt - 1];
          const answered = failedRenewals >= attempt;
          if (answered && offset !== undefined && now >= paidUntil + offset * DAY_MS) {
            work.push({ kind: "charge", subscription: current, attempt });
          }
        }
      }
      return work;
    },

    downgrade(accountId, reason) {
      return db.transaction(async (tx) => {
        const ended = await tx
          .delete(subscription)
          .where(eq(subscription.accountId, accountId))
          .returning({ accountId: subscription.accountId });
        if (ended.length === 0) return false;
        const txBilling = createBilling({ db: tx, clock });
        const free = await txBilling.publishedVersion("free");
        await txBilling.moveToPlanVersion(accountId, free.id);
        await txBilling.resetPlanCredits(accountId, 0, `downgrade:${reason}`);
        return true;
      });
    },

    async setSuspended(accountId, suspended) {
      const updated = await db
        .update(subscription)
        .set({ suspended })
        .where(eq(subscription.accountId, accountId))
        .returning({ accountId: subscription.accountId });
      return updated.length > 0;
    },

    async activeCount() {
      const [row] = await db.select({ total: count() }).from(subscription);
      return row?.total ?? 0;
    },
  };
}
