// PDF adapter entry point: prints a self-contained HTML document to PDF with headless Chrome
// (ADR 0006).
export { type ChromePdfConfig, createChromePdf, findChrome, pdfFromEnv } from "./lib/chrome-pdf";
export { isPdf, type PdfRenderer, type PdfRequest } from "./lib/pdf";
