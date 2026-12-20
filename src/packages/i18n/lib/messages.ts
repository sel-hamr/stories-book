import type { Locale } from "./locale";
import { ar } from "./messages/ar/index";
import { en, type Messages } from "./messages/en/index";
import { fr } from "./messages/fr/index";

const DICTIONARIES: Record<Locale, Messages> = { fr, en, ar };

/** Every UI string for one locale. Server-side only: client code gets them from the provider. */
export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale];
}
