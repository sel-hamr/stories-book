import {
  createBilling,
  createSubscriptions,
  isPrepaidMethod,
  type Subscription,
  type SubscriptionPeriod,
} from "../../billing/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { Email } from "../../email/index";
import type { Locale } from "../../i18n/index";
import { createPrinting, type Printing } from "../../printing/index";
import type { Storage } from "../../storage/index";
import { type Checkouts, createCheckouts, type WebhookResult } from "./checkouts";
import { applyPaymentEvent } from "./effects";
import { type BankDetails, createPaymentEmails } from "./emails";
import { itemText } from "./items";
import type { CheckoutSession, PaymentMethod, Payments, ProviderMethod } from "./payments";
import { remindPrepaid } from "./prepaid";
import { revenueSince } from "./revenue";
import { createTransfers, type Transfers } from "./transfers";

export interface CommerceDependencies {
  db: Database;
  /** The card provider: Payzone, or the mock in development. */
  payments: Payments;
  /** The YouCan Pay provider (prepaid periods, one-off purchases); not offered when absent. */
  youcanpay?: Payments | null;
  /** Where Parents transfer to; bank transfer is not offered when absent. */
  bank?: BankDetails | null;
  /** Holds bank transfer receipts. */
  storage: Storage;
  clock: Clock;
  email: Email;
  /** Public origin of the app, for links in emails. */
  appUrl: string;
}

interface PurchaseOptions {
  /** Where the Parent lands after paying. */
  returnUrl: string;
  locale: Locale;
  /** Default card. Transfer and YouCan Pay make a prepaid period, paid again to renew it. */
  method?: PaymentMethod;
  /** The Parent's IP address, which YouCan Pay asks for. */
  parentIp?: string;
}

/**
 * - checkout: go to `session.checkoutUrl` (a provider's page, or the transfer page with the RIB).
 * - already-subscribed: Pro by card already, or a prepaid period paid another way.
 * - unavailable: the payment method is not set up.
 */
export type PurchaseResult =
  | { kind: "checkout"; session: CheckoutSession }
  | { kind: "already-subscribed" }
  | { kind: "unknown-pack" }
  /** The Printed Book order is not this Account's, or no longer awaits payment. */
  | { kind: "not-payable" }
  | { kind: "unavailable" };

export interface RenewalRun {
  /** Accounts whose monthly Plan Credits were reset. */
  creditsReset: number;
  /** Renewal charges sent to the provider. */
  charged: number;
  /** Prepaid periods ending in 7 days whose Parent was emailed the RIB and upload link. */
  reminded: number;
  /** Accounts moved back to Free. */
  downgraded: number;
  /** Bank transfer receipts deleted 90 days after their decision. */
  receiptsPurged: number;
}

export interface Dashboard {
  /** Accounts on a paid Subscription now. */
  activePro: number;
  /** Bank transfers with a receipt awaiting an Admin's decision. */
  pendingPayments: number;
  /** Money received since the given date, MAD centimes, by payment method. */
  revenueMinorByMethod: Record<PaymentMethod, number>;
}

/** Selling Pro and Credit Packs: checkouts, their webhooks' effects and Subscription renewals. */
export interface Commerce {
  readonly checkouts: Checkouts;
  /** Bank transfers: receipts, the Pending payments queue, validation and rejection. */
  readonly transfers: Transfers;
  /** The RIB shown with each transfer reference, or null when bank transfer is not offered. */
  readonly bank: BankDetails | null;
  /** The payment methods offered (card always; YouCan Pay and transfer when set up). */
  readonly methods: readonly PaymentMethod[];
  /** Printed Book orders, paid through these checkouts. */
  readonly printing: Printing;
  subscription(accountId: string): Promise<Subscription | null>;
  /**
   * Starts a checkout for Pro (current Plan Version). Paid → Pro at once, with Plan Credits. By
   * transfer or YouCan Pay while a prepaid period runs, it pays the next period.
   */
  buyPro(
    accountId: string,
    period: SubscriptionPeriod,
    options: PurchaseOptions,
  ): Promise<PurchaseResult>;
  /** Starts a checkout for a Credit Pack. Paid (or validated) → its Pack Credits. */
  buyCreditPack(
    accountId: string,
    packId: string,
    options: PurchaseOptions,
  ): Promise<PurchaseResult>;
  /**
   * Starts the online payment of a Printed Book order: its total, or its deposit for cash on
   * delivery. Paid (or validated) → Paid / Deposit paid, and the Parent is emailed.
   */
  buyPrintedBook(
    accountId: string,
    orderId: string,
    options: PurchaseOptions,
  ): Promise<PurchaseResult>;
  /** Voluntary cancel: Pro stays until the end of the paid period, then Free. No refund. */
  cancel(accountId: string): Promise<boolean>;
  /** Undoes a cancel before the period ends. */
  resume(accountId: string): Promise<boolean>;
  /** Verifies a provider webhook (default the card one), records it once and applies its effect. */
  handleWebhook(request: Request, method?: ProviderMethod): Promise<WebhookResult>;
  /**
   * The sweep: monthly Plan Credits, card renewal charges and retries, prepaid reminders,
   * downgrades and the receipt purge. Safe to rerun.
   */
  runRenewals(): Promise<RenewalRun>;
  dashboard(since: Date): Promise<Dashboard>;
}

export function createCommerce(deps: CommerceDependencies): Commerce {
  const { db, payments, clock, storage } = deps;
  const youcanpay = deps.youcanpay ?? null;
  const bank = deps.bank ?? null;
  const methods: PaymentMethod[] = [
    "card",
    ...(youcanpay ? (["youcanpay"] as const) : []),
    ...(bank ? (["transfer"] as const) : []),
  ];
  const billing = createBilling({ db, clock });
  const subscriptions = createSubscriptions({ db, clock });
  const emails = createPaymentEmails(deps);
  const printingDeps = { clock, email: deps.email, appUrl: deps.appUrl };
  const printing = createPrinting({ db, ...printingDeps });
  const printingOn = {
    on: (tx: Database) => createPrinting({ db: tx, ...printingDeps }),
    app: printing,
  };
  const checkouts = createCheckouts({
    db,
    payments,
    youcanpay,
    clock,
    onEvent: (event, checkout, tx) =>
      applyPaymentEvent({ event, checkout, tx, clock, emails, printing: printingOn }),
  });
  const transfers = createTransfers({
    db,
    clock,
    storage,
    checkouts,
    emails,
    orderAwaitsPayment: async (orderId) =>
      (await printing.find(orderId))?.status === "pending-payment",
  });

  async function start(
    accountId: string,
    item: string,
    amountMinor: number,
    { method = "card", ...options }: PurchaseOptions,
  ): Promise<PurchaseResult> {
    if (!methods.includes(method)) return { kind: "unavailable" };
    const session = await checkouts.start({ accountId, item, amountMinor, ...options }, method);
    return { kind: "checkout", session };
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
    transfers,
    bank,
    methods,
    printing,

    subscription: (accountId) => subscriptions.of(accountId),

    async buyPro(accountId, period, options) {
      const current = await subscriptions.of(accountId);
      const prepaidMethod = isPrepaidMethod(options.method ?? "card");
      // Only a prepaid period is paid again, and only another prepaid way.
      if (current && !(current.prepaid && prepaidMethod)) return { kind: "already-subscribed" };
      // The next period stays on the Account's Plan Version, at its price.
      const pro = current
        ? await billing.planVersion(current.planVersionId)
        : await billing.publishedVersion("pro");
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

    async buyPrintedBook(accountId, orderId, options) {
      const order = await printing.of(accountId, orderId);
      if (order?.status !== "pending-payment") return { kind: "not-payable" };
      const item = itemText({ kind: "printed-book", orderId: order.id });
      return start(accountId, item, order.dueOnlineMinor, options);
    },

    cancel: (accountId) => subscriptions.setCancelAtPeriodEnd(accountId, true),

    async resume(accountId) {
      const current = await subscriptions.of(accountId);
      if (!current || current.paidUntil <= clock.now()) return false;
      return subscriptions.setCancelAtPeriodEnd(accountId, false);
    },

    handleWebhook: (request, method) => checkouts.handleWebhook(request, method),

    async runRenewals() {
      const run: RenewalRun = {
        creditsReset: 0,
        charged: 0,
        reminded: 0,
        downgraded: 0,
        receiptsPurged: 0,
      };
      run.creditsReset = await subscriptions.resetDueCredits();
      for (const work of await subscriptions.due()) {
        const { accountId, locale } = work.subscription;
        if (work.kind === "charge") {
          if (await chargeRenewal(work.subscription, work.attempt)) run.charged += 1;
        } else if (work.kind === "remind") {
          const context = { subscriptions, checkouts, emails, bank };
          if (await remindPrepaid(context, work.subscription)) run.reminded += 1;
        } else if (await subscriptions.downgrade(accountId, work.reason)) {
          run.downgraded += 1;
          await emails.downgraded(accountId, locale, work.reason);
        }
      }
      run.receiptsPurged = await transfers.purgeReceipts();
      return run;
    },

    async dashboard(since) {
      return {
        activePro: await subscriptions.activeCount(),
        pendingPayments: (await transfers.pending()).length,
        revenueMinorByMethod: await revenueSince(db, since),
      };
    },
  };
}
