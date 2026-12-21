import {
  createBilling,
  createSubscriptions,
  type Subscription,
  type SubscriptionPeriod,
} from "../../billing/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { Email } from "../../email/index";
import type { Locale } from "../../i18n/index";
import { type Checkouts, createCheckouts, type WebhookResult } from "./checkouts";
import { applyPaymentEvent } from "./effects";
import { createPaymentEmails } from "./emails";
import { itemText } from "./items";
import type { CheckoutSession, Payments } from "./payments";
import { revenueSince } from "./revenue";

export interface CommerceDependencies {
  db: Database;
  payments: Payments;
  clock: Clock;
  email: Email;
  /** Public origin of the app, for links in emails. */
  appUrl: string;
}

interface PurchaseOptions {
  /** Where the Parent lands after paying. */
  returnUrl: string;
  locale: Locale;
}

export type PurchaseResult =
  | { kind: "checkout"; session: CheckoutSession }
  | { kind: "already-subscribed" }
  | { kind: "unknown-pack" };

export interface RenewalRun {
  /** Accounts whose monthly Plan Credits were reset. */
  creditsReset: number;
  /** Renewal charges sent to the provider. */
  charged: number;
  /** Accounts moved back to Free. */
  downgraded: number;
}

export interface Dashboard {
  /** Accounts on a paid Subscription now. */
  activePro: number;
  /** Money received since the given date, MAD centimes, by payment method. */
  revenueMinorByMethod: Record<"card", number>;
}

/** Selling Pro and Credit Packs: checkouts, their webhooks' effects and Subscription renewals. */
export interface Commerce {
  readonly checkouts: Checkouts;
  subscription(accountId: string): Promise<Subscription | null>;
  /** Starts a card checkout for Pro (current Plan Version). Paid → Pro at once, with Plan Credits. */
  buyPro(
    accountId: string,
    period: SubscriptionPeriod,
    options: PurchaseOptions,
  ): Promise<PurchaseResult>;
  /** Starts a card checkout for a Credit Pack. Paid → its Pack Credits. */
  buyCreditPack(
    accountId: string,
    packId: string,
    options: PurchaseOptions,
  ): Promise<PurchaseResult>;
  /** Voluntary cancel: Pro stays until the end of the paid period, then Free. No refund. */
  cancel(accountId: string): Promise<boolean>;
  /** Undoes a cancel before the period ends. */
  resume(accountId: string): Promise<boolean>;
  /** Verifies a provider webhook, records it once and applies its effect. */
  handleWebhook(request: Request): Promise<WebhookResult>;
  /** The sweep: monthly Plan Credits, renewal charges and retries, downgrades. Safe to rerun. */
  runRenewals(): Promise<RenewalRun>;
  dashboard(since: Date): Promise<Dashboard>;
}

export function createCommerce(deps: CommerceDependencies): Commerce {
  const { db, payments, clock } = deps;
  const billing = createBilling({ db, clock });
  const subscriptions = createSubscriptions({ db, clock });
  const emails = createPaymentEmails(deps);
  const checkouts = createCheckouts({
    db,
    payments,
    clock,
    onEvent: (event, checkout, tx) => applyPaymentEvent({ event, checkout, tx, clock, emails }),
  });

  async function start(
    accountId: string,
    item: string,
    amountMinor: number,
    options: PurchaseOptions,
  ) {
    const session = await checkouts.start({ accountId, item, amountMinor, ...options });
    return { kind: "checkout" as const, session };
  }

  async function chargeRenewal(subscription: Subscription, attempt: number): Promise<boolean> {
    if (!(await subscriptions.claimCharge(subscription.accountId, attempt))) return false;
    const checkout = await checkouts.find(subscription.reference);
    try {
      const outcome = await payments.chargeAgain({
        reference: subscription.reference,
        chargeToken: checkout?.chargeToken ?? null,
        amountMinor: subscription.amountMinor,
      });
      if (outcome) await checkouts.record(outcome);
    } catch (error) {
      // A charge that can't be sent counts as a failed one: the Parent is told, retries follow.
      console.error(`[renewals] charge for ${subscription.accountId} could not be sent`, error);
      await checkouts.record({
        id: `unsent:${subscription.reference}:${subscription.paidUntil.toISOString()}:${attempt}`,
        type: "renewal.failed",
        reference: subscription.reference,
        amountMinor: subscription.amountMinor,
      });
    }
    return true;
  }

  return {
    checkouts,

    subscription: (accountId) => subscriptions.of(accountId),

    async buyPro(accountId, period, options) {
      const current = await subscriptions.of(accountId);
      if (current) return { kind: "already-subscribed" };
      const pro = await billing.publishedVersion("pro");
      const amount = period === "monthly" ? pro.priceMonthlyMinor : pro.priceYearlyMinor;
      const item = itemText({ kind: "subscription", planVersionId: pro.id, period });
      return start(accountId, item, amount, options);
    },

    async buyCreditPack(accountId, packId, options) {
      const pack = (await billing.creditPacks()).find((offer) => offer.id === packId);
      if (!pack) return { kind: "unknown-pack" };
      const item = itemText({ kind: "credit-pack", packId: pack.id, credits: pack.credits });
      return start(accountId, item, pack.priceMinor, options);
    },

    cancel: (accountId) => subscriptions.setCancelAtPeriodEnd(accountId, true),

    async resume(accountId) {
      const current = await subscriptions.of(accountId);
      if (!current || current.paidUntil <= clock.now()) return false;
      return subscriptions.setCancelAtPeriodEnd(accountId, false);
    },

    handleWebhook: (request) => checkouts.handleWebhook(request),

    async runRenewals() {
      const run: RenewalRun = { creditsReset: 0, charged: 0, downgraded: 0 };
      run.creditsReset = await subscriptions.resetDueCredits();
      for (const work of await subscriptions.due()) {
        const { accountId, locale } = work.subscription;
        if (work.kind === "charge") {
          if (await chargeRenewal(work.subscription, work.attempt)) run.charged += 1;
        } else if (await subscriptions.downgrade(accountId, work.reason)) {
          run.downgraded += 1;
          await emails.downgraded(accountId, locale, work.reason);
        }
      }
      return run;
    },

    async dashboard(since) {
      return {
        activePro: await subscriptions.activeCount(),
        revenueMinorByMethod: await revenueSince(db, since),
      };
    },
  };
}
