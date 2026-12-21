import {
  createBilling,
  createSubscriptions,
  RENEWAL_GRACE_DAYS,
  RENEWAL_RETRY_DAYS,
} from "../../billing/index";
import type { Clock } from "../../clock/index";
import { contactOf } from "../../identity/contact";
import type { Checkout, Transaction } from "./checkouts";
import type { PaymentEmails } from "./emails";
import { parseItem } from "./items";
import type { PaymentWebhookEvent } from "./payments";

const DAY_MS = 86_400_000;
/** The first renewal charge, then the retries. */
const RENEWAL_CHARGES = 1 + RENEWAL_RETRY_DAYS.length;

interface EffectInput {
  event: PaymentWebhookEvent;
  checkout: Checkout;
  tx: Transaction;
  clock: Clock;
  emails: PaymentEmails;
}

/**
 * What a newly recorded payment event does, in the transaction that records it: a paid Pro
 * checkout upgrades at once, a paid Credit Pack adds its Pack Credits, renewals extend the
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
      await subscriptions.activate({
        accountId: checkout.accountId,
        planVersionId: item.planVersionId,
        period: item.period,
        reference: checkout.reference,
        amountMinor: checkout.amountMinor,
        locale: checkout.locale,
      });
    } else if (item?.kind === "credit-pack") {
      await createBilling({ db: tx, clock }).grantPackCredits(
        checkout.accountId,
        item.credits,
        `credit-pack:${checkout.reference}`,
      );
    }
    return undefined;
  }

  // Renewals apply to the Subscription this checkout started, while it lasts.
  const current = await subscriptions.ofReference(checkout.reference);
  if (!current) return undefined;
  if (event.type === "renewal.succeeded") {
    await subscriptions.renewed(current.accountId);
    return undefined;
  }
  if (event.type === "renewal.failed") {
    const failures = await subscriptions.renewalFailed(current.accountId);
    const graceEndsAt = new Date(current.paidUntil.getTime() + RENEWAL_GRACE_DAYS * DAY_MS);
    return () =>
      emails.renewalFailed(current.accountId, current.locale, {
        plan: current.planName,
        graceEndsAt,
        retriesLeft: Math.max(0, RENEWAL_CHARGES - failures),
      });
  }
  return undefined;
}
