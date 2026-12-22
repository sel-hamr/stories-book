import {
  type Billing,
  createBilling,
  createSubscriptions,
  isPrepaidMethod,
  type SubscriptionPeriod,
} from "../../billing/index";
import type { Clock } from "../../clock/index";
import { contactOf } from "../../identity/contact";
import type { Printing } from "../../printing/index";
import type { Checkout, Transaction } from "./checkouts";
import type { PaymentEmails } from "./emails";
import { parseItem } from "./items";
import type { PaymentWebhookEvent } from "./payments";

interface EffectInput {
  event: PaymentWebhookEvent;
  checkout: Checkout;
  tx: Transaction;
  clock: Clock;
  emails: PaymentEmails;
  /** Printed Book orders, in the transaction (to mark one paid) and outside it (to email). */
  printing: { on(tx: Transaction): Printing; app: Printing };
}

/**
 * What a newly recorded payment event does, in the transaction that records it: a paid Pro
 * checkout upgrades at once (or extends a prepaid period), a paid Credit Pack adds its Pack Credits, renewals extend the
 * Subscription or count a failure. Returns the emails to send once it commits.
 */
export async function applyPaymentEvent({
  event,
  checkout,
  tx,
  clock,
  emails,
  printing,
}: EffectInput): Promise<(() => Promise<void>) | undefined> {
  // A deleted Account keeps its accounting records, and nothing is granted to it.
  if (!(await contactOf(tx, checkout.accountId))) return undefined;
  const subscriptions = createSubscriptions({ db: tx, clock });

  if (event.type === "payment.succeeded") {
    const item = parseItem(checkout.item);
    if (item?.kind === "subscription") {
      const current = await subscriptions.of(checkout.accountId);
      // A prepaid period paid again (transfer, YouCan Pay): one more period from its end.
      if (current?.prepaid && isPrepaidMethod(checkout.method)) {
        await subscriptions.extend(checkout.accountId, item.period);
        return undefined;
      }
      const version = await versionToActivate(createBilling({ db: tx, clock }), item, checkout);
      const activated = await subscriptions.activate({
        accountId: checkout.accountId,
        planVersionId: version.id,
        period: item.period,
        reference: checkout.reference,
        amountMinor: version.amountMinor,
        locale: checkout.locale,
        method: checkout.method,
      });
      // Two Pro checkouts paid one after the other: the second never replaces the first.
      if (!activated) {
        console.error(
          `[payments] ${checkout.reference} paid Pro for ${checkout.accountId}, already subscribed: refund it`,
        );
      }
    } else if (item?.kind === "credit-pack") {
      await createBilling({ db: tx, clock }).grantPackCredits(
        checkout.accountId,
        item.credits,
        `credit-pack:${checkout.reference}`,
      );
    } else if (item?.kind === "printed-book") {
      if (await printing.on(tx).markPaid(item.orderId, checkout.reference)) {
        return () => printing.app.emailStatus(item.orderId);
      }
      // Cancelled meanwhile, or already paid by another checkout: nothing to print for it.
      console.error(
        `[payments] ${checkout.reference} paid Printed Book ${item.orderId}, not awaiting payment: refund it`,
      );
    }
    return undefined;
  }

  // Renewals apply to the Subscription this checkout started, and only to a charge it awaits.
  const current = await subscriptions.ofReference(checkout.reference);
  if (!current) return undefined;
  if (event.type === "renewal.succeeded") {
    await subscriptions.renewed(current.accountId);
    return undefined;
  }
  if (event.type === "renewal.failed") {
    const failure = await subscriptions.renewalFailed(current.accountId);
    if (!failure) return undefined;
    return () =>
      emails.renewalFailed(current.accountId, current.locale, {
        plan: current.planName,
        graceEndsAt: failure.graceEndsAt,
        retriesLeft: failure.retriesLeft,
      });
  }
  return undefined;
}

/**
 * The Plan Version a paid Pro Checkout starts a Subscription on. Usually the one it was priced on;
 * when another version of the Plan was published since (e.g. a renewal transfer validated after
 * the Account went back to Free), the current one, unless it costs more for the period than was
 * paid: a price rise needs 30 days' notice, so the paid-for version stays until migrated.
 */
async function versionToActivate(
  billing: Billing,
  item: { planVersionId: number; period: SubscriptionPeriod },
  checkout: Checkout,
): Promise<{ id: number; amountMinor: number }> {
  const paidFor = { id: item.planVersionId, amountMinor: checkout.amountMinor };
  const { planId } = await billing.planVersion(item.planVersionId);
  const current = await billing.publishedVersion(planId);
  const price = item.period === "yearly" ? current.priceYearlyMinor : current.priceMonthlyMinor;
  if (current.id === paidFor.id || price > checkout.amountMinor) return paidFor;
  return { id: current.id, amountMinor: price };
}
