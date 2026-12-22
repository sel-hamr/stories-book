// The PDF's layout as one self-contained HTML document: a cover, one A4 landscape page per Story
// page (illustration on the reading-start side, text on the other), and an end page. `dir` and
// `lang` come from the Story's language, so Arabic is shaped and mirrored right-to-left.
import { directionOf, format, getMessages } from "../../i18n/index";
import type { StoryLanguage } from "../../stories/index";

export interface PdfPage {
  number: number;
  text: string;
  /** The illustration as a data URL, or null when it is missing. */
  image: string | null;
}

export interface PdfStory {
  title: string;
  language: StoryLanguage;
  starring: string[];
  chapter: number;
  pages: PdfPage[];
  /** Free Plans print a "Made with Stories Book" mark on every page. */
  watermarked: boolean;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const STYLE = `
@page { size: 297mm 210mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Fraunces", "IBM Plex Sans Arabic", Georgia, serif; color: #14342a; background: #f8f4ec; }
:lang(ar) body, body:lang(ar) { font-family: "IBM Plex Sans Arabic", "Fraunces", sans-serif; }
.sheet { position: relative; width: 297mm; height: 210mm; overflow: hidden; display: flex; break-after: page; background: #f8f4ec; }
.sheet:last-child { break-after: auto; }
.art { width: 210mm; height: 210mm; flex: none; background: #e9e2d3; }
.art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.words { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 18mm 14mm; }
.text { font-size: 17pt; line-height: 1.55; text-wrap: pretty; }
.text.long { font-size: 14pt; }
.number { margin-top: 10mm; font-size: 10pt; color: #5d6f66; }
.cover .words { padding: 20mm 16mm; }
.chapter { font-size: 11pt; color: #5d6f66; margin-bottom: 6mm; }
.title { font-size: 30pt; line-height: 1.15; font-weight: 600; }
.starring { margin-top: 8mm; font-size: 13pt; color: #3b5a4e; }
.end { align-items: center; justify-content: center; text-align: center; flex-direction: column; }
.end .title { font-size: 34pt; }
.mark { position: absolute; inset-inline: 0; bottom: 0; padding: 3mm 6mm; font: 600 9pt "Fraunces", sans-serif;
  color: #f8f4ec; background: rgba(20, 52, 42, 0.82); text-align: center; letter-spacing: 0.02em; }
.stamp { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-24deg);
  font: 700 54pt "Fraunces", sans-serif; color: rgba(20, 52, 42, 0.08); white-space: nowrap; pointer-events: none; }
`;

/** Pages with long text get a smaller size so a 16-page Story's densest page still fits. */
const LONG_TEXT = 420;

export function pdfDocument(story: PdfStory): string {
  const text = getMessages(story.language).rendering.pdf;
  const dir = directionOf(story.language);
  const mark = story.watermarked
    ? `<p class="mark">${escapeHtml(text.watermark)}</p><p class="stamp" aria-hidden="true">Stories Book</p>`
    : "";
  const art = (image: string | null) =>
    `<div class="art">${image ? `<img src="${image}" alt="">` : ""}</div>`;
  const names = new Intl.ListFormat(story.language, { type: "conjunction" }).format(story.starring);
  const cover = `<section class="sheet cover">${art(story.pages[0]?.image ?? null)}<div class="words">
    ${story.chapter > 1 ? `<p class="chapter">${escapeHtml(format(text.chapter, { number: story.chapter }))}</p>` : ""}
    <h1 class="title">${escapeHtml(story.title)}</h1>
    <p class="starring">${escapeHtml(format(text.starring, { names }))}</p>
  </div>${mark}</section>`;
  const pages = story.pages.map(
    (page) => `<section class="sheet">${art(page.image)}<div class="words">
    <p class="text${page.text.length > LONG_TEXT ? " long" : ""}">${escapeHtml(page.text)}</p>
    <p class="number">${escapeHtml(format(text.page, { number: page.number }))}</p>
  </div>${mark}</section>`,
  );
  const end = `<section class="sheet end"><p class="title">${escapeHtml(text.end)}</p>${mark}</section>`;
  return `<!doctype html><html lang="${story.language}" dir="${dir}"><head><meta charset="utf-8">
<title>${escapeHtml(story.title)}</title><style>${STYLE}</style></head>
<body>${cover}${pages.join("")}${end}</body></html>`;
}
