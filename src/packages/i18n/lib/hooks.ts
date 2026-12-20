"use client";

import { useContext } from "react";
import { LocaleContext, type LocaleContextValue } from "./context";
import { directionOf } from "./locale";
import type { Messages } from "./messages/en/index";

function useLocaleContext(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useMessages and useLocale need a LocaleProvider above them.");
  return value;
}

export function useMessages(): Messages {
  return useLocaleContext().messages;
}

export function useLocale() {
  const { locale } = useLocaleContext();
  const direction = directionOf(locale);
  return { locale, direction, rtl: direction === "rtl" };
}
