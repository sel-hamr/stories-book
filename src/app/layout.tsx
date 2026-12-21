import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LocaleProvider } from "../packages/i18n/client";
import { directionOf, getMessages } from "../packages/i18n/index";
import { getLocale } from "../packages/i18n/server";
import { DevPanelSlot } from "./dev/dev-panel-slot";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { common } = getMessages(await getLocale());
  return {
    title: common.metaTitle,
    description: common.metaDescription,
    icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f4ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0d221b" },
  ],
};

// Pick the colour mode before first paint. Keep in sync with src/packages/color-mode.
const COLOR_MODE_SCRIPT = `(() => {
  let mode = null;
  try {
    mode = localStorage.getItem("color-mode");
  } catch {}
  if (mode !== "light" && mode !== "dark") {
    mode = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.classList.add(mode);
  document.documentElement.style.colorScheme = mode;
})();`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The UI language comes from the locale cookie, else Accept-Language, else French.
  const locale = await getLocale();
  return (
    // The pre-paint script sets the colour-mode class before React hydrates.
    <html lang={locale} dir={directionOf(locale)} suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, trusted pre-paint script */}
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body>
        <LocaleProvider locale={locale} messages={getMessages(locale)}>
          {children}
          <DevPanelSlot />
        </LocaleProvider>
      </body>
    </html>
  );
}
