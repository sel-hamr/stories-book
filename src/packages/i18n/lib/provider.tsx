"use client";

import type { ReactNode } from "react";
import { LocaleContext, type LocaleContextValue } from "./context";

interface LocaleProviderProps extends LocaleContextValue {
  children: ReactNode;
}

/** Hands the request's locale and dictionary to client components. Set once in the root layout. */
export function LocaleProvider({ locale, messages, children }: LocaleProviderProps) {
  return <LocaleContext value={{ locale, messages }}>{children}</LocaleContext>;
}
