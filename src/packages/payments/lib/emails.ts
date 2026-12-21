import type { Clock } from "../../clock/index";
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
  downgraded(accountId: string, locale: Locale, reason: "cancelled" | "unpaid"): Promise<void>;
}

export function createPaymentEmails(deps: {
  db: Database;
  email: Email;
  appUrl: string;
  clock: Clock;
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
  };
}
