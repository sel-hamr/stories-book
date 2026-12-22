// Production PDF adapter: headless Chrome prints the document (puppeteer-core, ADR 0006). Chrome
// shapes Arabic and lays out right-to-left text like the reader does, which PDF libraries don't.
// The app's fonts are embedded from node_modules so the PDF looks the same on every machine.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import puppeteer from "puppeteer-core";
import type { PdfRenderer } from "./pdf";

/** The fonts the document's CSS names, each from its @fontsource file. */
const FONTS = [
  {
    family: "Fraunces",
    weight: "100 900",
    file: "@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2",
    range: "U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122",
  },
  {
    family: "Fraunces",
    weight: "100 900",
    file: "@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-normal.woff2",
    range: "U+0100-02AF, U+0300-0301, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0",
  },
  ...[400, 600].map((weight) => ({
    family: "IBM Plex Sans Arabic",
    weight: String(weight),
    file: `@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-${weight}-normal.woff2`,
    range:
      "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC",
  })),
];

const fontCss = new Map<string, Promise<string>>();

/**
 * `@font-face` rules with the font files inline, read once per root. A missing file is an error:
 * without IBM Plex Sans Arabic, Arabic would print in whatever font the server happens to have.
 */
function embeddedFonts(root: string): Promise<string> {
  let css = fontCss.get(root);
  if (!css) {
    css = Promise.all(
      FONTS.map(async (font) => {
        const path = join(root, "node_modules", ...font.file.split("/"));
        if (!existsSync(path)) throw new Error(`PDF font missing: ${path}`);
        const data = (await readFile(path)).toString("base64");
        return `@font-face{font-family:"${font.family}";font-weight:${font.weight};font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2");unicode-range:${font.range};}`;
      }),
    ).then((rules) => rules.join("\n"));
    css.catch(() => fontCss.delete(root));
    fontCss.set(root, css);
  }
  return css;
}

/** At most this many Chromes print at once on one server; the others wait their turn. */
const MAX_CHROMES = 2;
let running = 0;
const waiting: (() => void)[] = [];

async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (running >= MAX_CHROMES) await new Promise<void>((resolve) => waiting.push(resolve));
  running += 1;
  try {
    return await work();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

/** Where Chrome usually lives, per platform, when CHROME_PATH is not set. */
const CHROME_PATHS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

export function findChrome(env: Partial<NodeJS.ProcessEnv> = process.env): string {
  const path = env.CHROME_PATH || CHROME_PATHS.find((candidate) => existsSync(candidate));
  if (!path) throw new Error("No Chrome found to print PDFs. Set CHROME_PATH.");
  return path;
}

export interface ChromePdfConfig {
  executablePath: string;
  /** Where node_modules is, for the fonts. Defaults to the working directory. */
  root?: string;
}

/**
 * One Chrome per document (slower than a pool, but nothing leaks between renders), at most
 * MAX_CHROMES at once. The document's own scripts never run and nothing outside it loads.
 */
export function createChromePdf({
  executablePath,
  root = process.cwd(),
}: ChromePdfConfig): PdfRenderer {
  return {
    async render({ html }) {
      const fonts = await embeddedFonts(root);
      const content = html.replace("</head>", `<style>${fonts}</style></head>`);
      return inTurn(() => print(executablePath, content));
    },
  };
}

async function print(executablePath: string, content: string): Promise<Uint8Array> {
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--font-render-hinting=none"],
  });
  try {
    const page = await browser.newPage();
    // Everything is inline: no request may leave the document.
    await page.setRequestInterception(true);
    page.on("request", (request) =>
      request.url().startsWith("data:") ? request.continue() : request.abort(),
    );
    // The document's own scripts never run; puppeteer's font wait below still can.
    await page.setJavaScriptEnabled(false);
    await page.setContent(content, { waitUntil: "load", timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    return new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}

/** The app's PDF renderer: local Chrome (CHROME_PATH or a usual install). */
export function pdfFromEnv(env: Partial<NodeJS.ProcessEnv> = process.env): PdfRenderer {
  return createChromePdf({ executablePath: findChrome(env) });
}
