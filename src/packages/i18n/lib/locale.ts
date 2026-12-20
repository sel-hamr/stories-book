export const LOCALES = ["fr", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export type Direction = "ltr" | "rtl";

/** French is the fallback when neither the cookie nor the browser names a supported language. */
export const DEFAULT_LOCALE: Locale = "fr";

/** The cookie that remembers the language a visitor picked with the switch. */
export const LOCALE_COOKIE = "locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): Direction {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Supported locales named in an Accept-Language header, best quality first. */
function fromAcceptLanguage(header: string): Locale | undefined {
  const ranked = header
    .split(",")
    .map((part, order) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
      const quality = q ? Number(q.slice(2)) : 1;
      const language = tag.trim().toLowerCase().split("-")[0];
      return { language, quality: Number.isNaN(quality) ? 0 : quality, order };
    })
    .filter((entry) => entry.quality > 0 && isLocale(entry.language))
    .sort((a, b) => b.quality - a.quality || a.order - b.order);
  const best = ranked[0]?.language;
  return isLocale(best) ? best : undefined;
}

interface LocaleSources {
  cookie?: string | null;
  acceptLanguage?: string | null;
}

/** The UI language: the visitor's choice, else the browser's languages, else French. */
export function resolveLocale({ cookie, acceptLanguage }: LocaleSources): Locale {
  if (isLocale(cookie)) return cookie;
  return (acceptLanguage && fromAcceptLanguage(acceptLanguage)) || DEFAULT_LOCALE;
}

/** Fills `{name}` placeholders in a message. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** Each language named in its own script, as the language switch shows it. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  ar: "العربية",
};
