import type { PdfRenderer } from "./pdf";

export interface FakePdf extends PdfRenderer {
  /** Every document printed, oldest first. */
  readonly documents: readonly string[];
}

/** A tiny but real-looking PDF header, then the document, so tests can read what was printed. */
export function createFakePdf(): FakePdf {
  const documents: string[] = [];
  return {
    documents,
    async render({ html }) {
      documents.push(html);
      return new TextEncoder().encode(`%PDF-1.7\n${html}`);
    },
  };
}
