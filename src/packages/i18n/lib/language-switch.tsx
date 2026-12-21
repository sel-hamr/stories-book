"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useLocale, useMessages } from "./hooks";
import { directionOf, LANGUAGE_NAMES, LOCALE_COOKIE, LOCALES, type Locale } from "./locale";

const ONE_YEAR = 60 * 60 * 24 * 365;
const SHORT: Record<Locale, string> = { fr: "FR", en: "EN", ar: "ع" };

function choose(locale: Locale) {
  // biome-ignore lint/suspicious/noDocumentCookie: one first-party preference cookie, no store needed
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  const root = document.documentElement;
  root.lang = locale;
  root.dir = directionOf(locale);
}

/**
 * FR · EN · ع: remembers the choice in a cookie and re-renders the page in that language.
 * `collapsed` shows only the current language until hovered or focused.
 */
export function LanguageSwitch({
  className,
  collapsed = false,
}: {
  className?: string;
  collapsed?: boolean;
}) {
  const { locale: current } = useLocale();
  const { common } = useMessages();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div
      role="group"
      aria-label={common.language}
      aria-busy={pending}
      className={`group/lang flex items-center rounded-full bg-glass p-1 backdrop-blur-xl ${className ?? ""}`}
    >
      {LOCALES.map((locale) => {
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-pressed={active}
            aria-label={LANGUAGE_NAMES[locale]}
            onClick={() => {
              if (active) return;
              choose(locale);
              startTransition(() => router.refresh());
            }}
            className={`grid h-9 place-items-center overflow-hidden rounded-full text-[13px] font-medium whitespace-nowrap transition-[background-color,color,max-width,min-width,padding,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              active
                ? "bg-foreground text-background"
                : "text-foreground/70 hover:bg-foreground/[0.06] hover:text-foreground"
            } ${
              collapsed && !active
                ? "max-w-0 min-w-0 px-0 opacity-0 group-hover/lang:max-w-12 group-hover/lang:min-w-9 group-hover/lang:px-2.5 group-hover/lang:opacity-100 group-focus-within/lang:max-w-12 group-focus-within/lang:min-w-9 group-focus-within/lang:px-2.5 group-focus-within/lang:opacity-100"
                : "max-w-12 min-w-9 px-2.5"
            }`}
          >
            {SHORT[locale]}
          </button>
        );
      })}
    </div>
  );
}
