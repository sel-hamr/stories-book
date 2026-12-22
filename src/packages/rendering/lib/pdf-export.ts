// A finished Story as a PDF. A Story is final once ready, so each variant is printed once and kept
// in storage under the Story's keys (deleted with it). The Plan decides the variant at download
// time: a Parent who goes Pro gets the clean one, one who goes back to Free the watermarked one.
import type { Billing } from "../../billing/index";
import type { PdfRenderer } from "../../pdf/index";
import type { Storage } from "../../storage/index";
import { derivedKeys, type PdfVariant, type Stories, toDataUrl } from "../../stories/index";
import { pdfDocument } from "./pdf-document";
import type { PdfResult } from "./types";

/** `Adam and the Sea Turtle` → `adam-and-the-sea-turtle.pdf`; Arabic letters are kept. */
export function pdfFileName(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${slug || "story"}.pdf`;
}

export function createPdfExport(deps: {
  billing: Billing;
  storage: Storage;
  pdf: PdfRenderer;
  stories: Stories;
}) {
  const { billing, storage, pdf, stories } = deps;

  /** Clean when the Plan (with its Overrides) has the clean PDF feature, watermarked otherwise. */
  async function variantFor(accountId: string): Promise<PdfVariant> {
    return (await billing.entitlements(accountId)).cleanPdf ? "clean" : "watermarked";
  }

  async function exportPdf(accountId: string, storyId: string): Promise<PdfResult> {
    const story = await stories.get(accountId, storyId);
    if (!story) return { kind: "not-found" };
    if (story.status !== "ready") return { kind: "not-ready" };
    const variant = await variantFor(accountId);
    const title = story.title ?? "";
    const fileName = pdfFileName(title);
    const key = derivedKeys.pdf(story.id, variant);
    const kept = await storage.get(key);
    if (kept) return { kind: "pdf", pdf: { fileName, variant, bytes: kept } };
    const pages = await Promise.all(
      story.pages.map(async (page) => {
        const image = await stories.pageImage(accountId, story.id, page.number);
        const dataUrl = image ? toDataUrl(image.bytes) : null;
        return { number: page.number, text: page.text, image: dataUrl };
      }),
    );
    const bytes = await pdf.render({
      html: pdfDocument({
        title,
        language: story.language,
        starring: story.starring,
        chapter: story.chapter,
        pages,
        watermarked: variant === "watermarked",
      }),
    });
    // Deleted while it printed: its files are gone, so this one is not kept either.
    if (await stories.get(accountId, storyId)) await storage.put(key, bytes);
    return { kind: "pdf", pdf: { fileName, variant, bytes } };
  }

  return { exportPdf, variantFor };
}
