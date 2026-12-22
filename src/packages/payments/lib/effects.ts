import { createBilling, createSubscriptions } from "../../billing/index";
import type { Clock } from "../../clock/index";
import { contactOf } from "../../identity/contact";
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
}: EffectInput): Promise<(() => Promise<void>) | undefined> {
  // A deleted Account keeps its accounting records, and nothing is granted to it.
  if (!(await contactOf(tx, checkout.accountId))) return undefined;
  const subscriptions = createSubscriptions({ db: tx, clock });

  if (event.type === "payment.succeeded") {
    const item = parseItem(checkout.item);
    if (item?.kind === "subscription") {
      const current = await subscriptions.of(checkout.accountId);
      // A prepaid period paid again (transfer, YouCan Pay): one more period from its end.
      if (current?.prepaid && checkout.method !== "card") {
        await subscriptions.extend(checkout.accountId, item.period);
        return undefined;
      }
      const activated = await subscriptions.activate({
        accountId: checkout.accountId,
        planVersionId: item.planVersionId,
        period: item.period,
        reference: checkout.reference,
        amountMinor: checkout.amountMinor,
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
