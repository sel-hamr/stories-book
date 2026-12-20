import { createContext } from "react";
import type { Locale } from "./locale";
import type { Messages } from "./messages/en/index";

export interface LocaleContextValue {
  locale: Locale;
  messages: Messages;
}

export const LocaleContext = createContext<LocaleContextValue | null>(null);
