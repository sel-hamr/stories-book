import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stories Book: your child is the hero of the story",
  description:
    "Personalised illustrated stories starring your own children, in French, English or Arabic. Read them on screen, listen to them, or get them printed and delivered in Morocco.",
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
};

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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The pre-paint script sets the colour-mode class before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, trusted pre-paint script */}
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
