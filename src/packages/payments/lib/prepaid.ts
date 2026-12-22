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
  const { accountId, locale, planVersionId, period, amountMinor } = subscription;
  if (!(await subscriptions.claimReminder(accountId))) return false;
  const details = {
    plan: subscription.planName,
    endsAt: subscription.paidUntil,
    amountMinor,
  };
  if (!bank) {
    await emails.prepaidReminder(accountId, locale, {
      ...details,
      reference: null,
      path: "/account",
    });
    return true;
  }
  const item = itemText({ kind: "subscription", planVersionId, period });
  const { reference } = await checkouts.start(
    { accountId, item, amountMinor, returnUrl: "/account", locale },
    "transfer",
  );
  await emails.prepaidReminder(accountId, locale, {
    ...details,
    reference: { code: reference, bank },
    path: transferPageUrl(reference),
  });
  return true;
}
