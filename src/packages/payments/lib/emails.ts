import type { DowngradeReason } from "../../billing/index";
import type { Database } from "../../db/index";
import { type Email, linkEmail } from "../../email/index";
import { format, getMessages, type Locale } from "../../i18n/index";
import { contactOf } from "../../identity/contact";

function day(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "Africa/Casablanca",
  }).format(date);
}

export interface PaymentEmails {
  /** A renewal charge failed: Pro stays during the grace period, we try again. */
  renewalFailed(
    accountId: string,
    locale: Locale,
    details: { plan: string; graceEndsAt: Date; retriesLeft: number },
  ): Promise<void>;
  /** The Account is back on Free. */
  downgraded(accountId: string, locale: Locale, reason: DowngradeReason): Promise<void>;
  /** An Admin validated a bank transfer: the purchase is granted. */
  transferValidated(accountId: string, locale: Locale, details: TransferDetails): Promise<void>;
  /** An Admin rejected a bank transfer, with the reason: nothing is granted. */
  transferRejected(
    accountId: string,
    locale: Locale,
    details: TransferDetails & { reason: string },
  ): Promise<void>;
  /**
   * A prepaid period ends in 7 days: the RIB, the reference of the transfer that renews it and
   * the link to upload its receipt (or pay online from the Account).
   */
  prepaidReminder(accountId: string, locale: Locale, details: ReminderDetails): Promise<void>;
}

export interface ReminderDetails {
  plan: string;
  endsAt: Date;
  amountMinor: number;
  /** The new transfer's reference and where to send it; null pays again online. */
  reference: { code: string; bank: BankDetails } | null;
  /** The link's path: the transfer page, or the Account page. */
  path: string;
}

export interface TransferDetails {
  reference: string;
  amountMinor: number;
}

/** Where the business receives bank transfers, shown to the Parent with the reference. */
export interface BankDetails {
  holder: string;
  bank: string;
  rib: string;
}

function money(minor: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "MAD" }).format(minor / 100);
}

export function createPaymentEmails(deps: {
  db: Database;
  email: Email;
  appUrl: string;
}): PaymentEmails {
  const { db, email, appUrl } = deps;
  const url = `${appUrl}/account`;

  async function send(
    accountId: string,
    locale: Locale,
    content: (text: ReturnType<typeof getMessages>) => {
      subject: string;
      body: string;
      action: string;
      url?: string;
      footer?: string;
    },
  ) {
    const parent = await contactOf(db, accountId);
    if (!parent) return;
    const text = getMessages(locale);
    await email.send(
      linkEmail({
        to: parent.email,
        locale,
        greeting: format(text.accountEmails.greeting, { name: parent.name }),
        url,
        ...content(text),
      }),
    );
  }

  return {
    renewalFailed(accountId, locale, { plan, graceEndsAt, retriesLeft }) {
      return send(accountId, locale, ({ paymentEmails: text }) => ({
        subject: format(text.renewalFailed.subject, { plan }),
        body: format(retriesLeft > 0 ? text.renewalFailed.retry : text.renewalFailed.last, {
          plan,
          date: day(graceEndsAt, locale),
        }),
        action: text.action,
      }));
    },
    downgraded(accountId, locale, reason) {
      return send(accountId, locale, ({ paymentEmails: text }) => ({
        subject: text.downgraded.subject,
        body: text.downgraded[reason],
        action: text.action,
      }));
    },
    transferValidated(accountId, locale, { reference, amountMinor }) {
      return send(accountId, locale, ({ paymentEmails: text }) => ({
        subject: text.transferValidated.subject,
        body: format(text.transferValidated.body, {
          reference,
          amount: money(amountMinor, locale),
        }),
        action: text.action,
      }));
    },
    transferRejected(accountId, locale, { reference, amountMinor, reason }) {
      return send(accountId, locale, ({ paymentEmails: text }) => ({
        subject: text.transferRejected.subject,
        body: format(text.transferRejected.body, {
          reference,
          amount: money(amountMinor, locale),
          reason,
        }),
        action: text.action,
      }));
    },
    prepaidReminder(accountId, locale, { plan, endsAt, amountMinor, reference, path }) {
      return send(accountId, locale, ({ paymentEmails: { prepaidReminder: text } }) => {
        const values = { plan, date: day(endsAt, locale), amount: money(amountMinor, locale) };
        return {
          subject: format(text.subject, values),
          body: reference
            ? format(text.body, {
                ...values,
                reference: reference.code,
                holder: reference.bank.holder,
                bank: reference.bank.bank,
                rib: reference.bank.rib,
              })
            : format(text.bodyOnline, values),
          action: reference ? text.action : text.actionOnline,
          url: `${appUrl}${path}`,
          footer: reference ? text.footer : undefined,
        };
      });
    },
  };
}
