import type { Subscription, Subscriptions } from "../../billing/index";
import { type Checkouts, transferPageUrl } from "./checkouts";
import type { BankDetails, PaymentEmails } from "./emails";
import { itemText } from "./items";

interface ReminderContext {
  subscriptions: Subscriptions;
  checkouts: Checkouts;
  emails: PaymentEmails;
  bank: BankDetails | null;
}

/**
 * A prepaid period ends in 7 days: the Parent gets the RIB with the reference of a new transfer
 * for the next period (same Plan Version, period and price) and the link to upload its receipt.
 * Without bank transfer, the link is the Account page, to pay again online. Sent once per period.
 */
export async function remindPrepaid(
  { subscriptions, checkouts, emails, bank }: ReminderContext,
  subscription: Subscription,
): Promise<boolean> {
  const { accountId, locale, amountMinor } = subscription;
  if (!(await subscriptions.claimReminder(accountId))) return false;
  const details = {
    plan: subscription.planName,
    endsAt: subscription.paidUntil,
    amountMinor,
  };
  const online = { ...details, reference: null, path: "/account" };
  const reference = bank ? await startNextTransfer(checkouts, subscription) : null;
  if (!bank || !reference) {
    await emails.prepaidReminder(accountId, locale, online);
    return true;
  }
  await emails.prepaidReminder(accountId, locale, {
    ...details,
    reference: { code: reference, bank },
    path: transferPageUrl(reference),
  });
  return true;
}

/** The bank transfer for the next period, or null when it can't be started (then pay online). */
async function startNextTransfer(
  checkouts: Checkouts,
  { accountId, locale, planVersionId, period, amountMinor }: Subscription,
): Promise<string | null> {
  const item = itemText({ kind: "subscription", planVersionId, period });
  try {
    const { reference } = await checkouts.start(
      { accountId, item, amountMinor, returnUrl: "/account", locale },
      "transfer",
    );
    return reference;
  } catch (error) {
    // The reminder is claimed already: it still goes, with the Account page to pay from.
    console.error(`[prepaid] no transfer started for ${accountId}`, error);
    return null;
  }
}
