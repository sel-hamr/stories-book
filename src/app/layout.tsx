import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Softfocus: the design model that starts soft",
  description:
    "Softfocus is a design model that turns loose ideas into finished visuals you can steer frame by frame.",
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0e" },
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
        <link
          rel="preload"
          href="/fonts/geist-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, trusted pre-paint script */}
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
