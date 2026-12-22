import type { Locale } from "./locale";

/** An amount in MAD centimes, in the reader's language (e.g. "99,00 MAD"). */
export function formatMoney(minor: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "MAD" }).format(minor / 100);
}

/** A day in full in the reader's language, in Morocco's time zone (e.g. "15 février 2026"). */
export function formatDay(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "Africa/Casablanca",
  }).format(date);
}
