/** A self-contained HTML document to print: images and fonts inline, page size set by `@page`. */
export interface PdfRequest {
  html: string;
}

/** PDF adapter: turns a laid-out HTML document into PDF bytes. */
export interface PdfRenderer {
  render(request: PdfRequest): Promise<Uint8Array>;
}

/** Whether these bytes start like a PDF file. */
export function isPdf(bytes: Uint8Array): boolean {
  return Buffer.from(bytes.slice(0, 5)).toString("ascii") === "%PDF-";
}
