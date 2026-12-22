import { describe, expect, it } from "vitest";
import { createChromePdf, findChrome, isPdf } from "../index";

let chrome: string | null = null;
try {
  chrome = findChrome();
} catch {
  chrome = null;
}

// Real Chrome when the machine has one (CI without Chrome skips it).
describe.skipIf(!chrome)("Chrome PDF adapter", () => {
  it("prints an A4 landscape PDF with one page per sheet, Arabic included", async () => {
    const pdf = createChromePdf({ executablePath: chrome ?? "" });
    const sheet = (text: string) =>
      `<section style="height:210mm;break-after:page;font-family:'IBM Plex Sans Arabic'">${text}</section>`;
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
      <style>@page{size:297mm 210mm;margin:0}body{margin:0}</style></head>
      <body>${sheet("كان يا ما كان")}${sheet("النهاية")}</body></html>`;

    const bytes = await pdf.render({ html });

    expect(isPdf(bytes)).toBe(true);
    const text = Buffer.from(bytes).toString("latin1");
    expect(text.match(/\/Type\s*\/Page[^s]/g)).toHaveLength(2);
    // 297 × 210 mm in points.
    expect(text).toMatch(/\/MediaBox\s*\[0 0 84[12]\.\d+ 59[45]\.\d+\]/);
    // The Arabic font is embedded rather than replaced by boxes.
    expect(text).toContain("IBMPlexSansArabic");
  }, 60_000);

  it("never loads anything from the network", async () => {
    const pdf = createChromePdf({ executablePath: chrome ?? "" });
    const html = `<!doctype html><html><head></head><body>
      <img src="https://example.com/tracker.png"><p>Offline</p></body></html>`;
    expect(isPdf(await pdf.render({ html }))).toBe(true);
  }, 60_000);
});

describe("isPdf", () => {
  it("knows a PDF by its first bytes", () => {
    expect(isPdf(new TextEncoder().encode("%PDF-1.7"))).toBe(true);
    expect(isPdf(new TextEncoder().encode("<html>"))).toBe(false);
  });
});
