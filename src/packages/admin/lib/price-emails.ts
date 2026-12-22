import type { ScheduledMigration } from "../../billing/index";
import type { Database } from "../../db/index";
import { type Email, linkEmail } from "../../email/index";
import { DEFAULT_LOCALE, format, getMessages, type Locale } from "../../i18n/index";
import { contactOf } from "../../identity/contact";

const day = (date: Date, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Casablanca" }).format(
    date,
  );

const mad = (minor: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "MAD" }).format(minor / 100);

/**
 * Tells a Parent their Plan's price rises on a date (30 days ahead), at the price of their
 * Subscription's period, in their payment language (French without one).
 */
export async function sendPriceNotice(
  deps: { db: Database; email: Email; appUrl: string },
  migration: ScheduledMigration,
): Promise<void> {
  const parent = await contactOf(deps.db, migration.accountId);
  if (!parent) return;
  const locale = migration.locale ?? DEFAULT_LOCALE;
  const text = getMessages(locale);
  const values = {
    plan: migration.planName,
    date: day(migration.effectiveAt, locale),
    amount: mad(migration.toMinor, locale),
    previous: mad(migration.fromMinor, locale),
  };
  const body = migration.period === "yearly" ? text.priceEmails.bodyYearly : text.priceEmails.body;
  await deps.email.send(
    linkEmail({
      to: parent.email,
      locale,
      subject: format(text.priceEmails.subject, values),
      greeting: format(text.accountEmails.greeting, { name: parent.name }),
      body: format(body, values),
      action: text.priceEmails.action,
      url: `${deps.appUrl}/account`,
    }),
  );
}
