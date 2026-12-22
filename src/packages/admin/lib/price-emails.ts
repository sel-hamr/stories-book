import { eq } from "drizzle-orm";
import type { ScheduledMigration } from "../../billing/index";
import type { Database } from "../../db/index";
import { subscription } from "../../db/schema";
import { type Email, linkEmail } from "../../email/index";
import { DEFAULT_LOCALE, format, getMessages, type Locale } from "../../i18n/index";
import { contactOf } from "../../identity/contact";

const day = (date: Date, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Casablanca" }).format(
    date,
  );

const mad = (minor: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "MAD" }).format(minor / 100);

/** Tells a Parent their Plan's price rises on a date (30 days ahead), in their payment language. */
export async function sendPriceNotice(
  deps: { db: Database; email: Email; appUrl: string },
  migration: ScheduledMigration,
  planName: string,
): Promise<void> {
  const parent = await contactOf(deps.db, migration.accountId);
  if (!parent) return;
  const [sub] = await deps.db
    .select({ locale: subscription.locale })
    .from(subscription)
    .where(eq(subscription.accountId, migration.accountId));
  const locale = sub?.locale ?? DEFAULT_LOCALE;
  const text = getMessages(locale);
  const values = {
    plan: planName,
    date: day(migration.effectiveAt, locale),
    amount: mad(migration.toMinor, locale),
    previous: mad(migration.fromMinor, locale),
  };
  await deps.email.send(
    linkEmail({
      to: parent.email,
      locale,
      subject: format(text.priceEmails.subject, values),
      greeting: format(text.accountEmails.greeting, { name: parent.name }),
      body: format(text.priceEmails.body, values),
      action: text.priceEmails.action,
      url: `${deps.appUrl}/account`,
    }),
  );
}
