import { createNarration } from "./narration";
import { createPdfExport } from "./pdf-export";
import type { Rendering, RenderingDependencies } from "./types";

/** Rendering reads Stories through their own interface (ownership, pages, illustrations). */
export function createRendering(deps: RenderingDependencies): Rendering {
  const narration = createNarration(deps);
  return {
    pdf: createPdfExport(deps),
    narration: narration.narration,
    addNarration: narration.add,
    narrate: narration.narrate,
    unfinished: narration.unfinished,
    pageAudio: narration.pageAudio,
  };
}
