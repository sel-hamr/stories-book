import { headers } from "next/headers";
import { type Locale, localeOfHeaders } from "./locale";

/** The current request's UI language, from the locale cookie or Accept-Language. */
export async function getLocale(): Promise<Locale> {
  return localeOfHeaders(await headers());
}
