import { createNarration } from "./narration";
import { createPdfExport } from "./pdf-export";
import type { Rendering, RenderingDependencies } from "./types";

/** Rendering reads Stories through their own interface (ownership, pages, illustrations). */
export function createRendering(deps: RenderingDependencies): Rendering {
  const narration = createNarration(deps);
  const pdf = createPdfExport(deps);
  return {
    pdf: pdf.exportPdf,
    pdfVariant: pdf.variantFor,
    narration: narration.narration,
    addNarration: narration.add,
    narrate: narration.narrate,
    unfinishedNarrations: narration.unfinished,
    pageAudio: narration.pageAudio,
  };
}
