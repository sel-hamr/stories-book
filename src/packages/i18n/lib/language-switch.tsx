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

/** FR · EN · ع: remembers the choice in a cookie and re-renders the page in that language. */
export function LanguageSwitch({ className }: { className?: string }) {
  const { locale: current } = useLocale();
  const { common } = useMessages();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div
      role="group"
      aria-label={common.language}
      aria-busy={pending}
      className={`flex items-center rounded-full bg-glass p-1 backdrop-blur-xl ${className ?? ""}`}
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
            className={`grid h-9 min-w-9 place-items-center rounded-full px-2.5 text-[13px] font-medium transition-[background-color,color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              active
                ? "bg-foreground text-background"
                : "text-foreground/70 hover:bg-foreground/[0.06] hover:text-foreground"
            }`}
          >
            {SHORT[locale]}
          </button>
        );
      })}
    </div>
  );
}
