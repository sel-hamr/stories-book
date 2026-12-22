// Rendering entry point: a finished Story as a PDF (watermarked on Free, clean when the Plan has
// the feature, Arabic right-to-left) and its narration (Pro, paid in Credits, recorded in the
// background with retries and a refund on failure, played in the reader). See ADR 0006.
export { NARRATION_ATTEMPTS } from "./lib/narration";
export { createRendering } from "./lib/rendering";
export type {
  AddNarrationResult,
  NarrationStatus,
  NarrationView,
  PageAudio,
  PdfResult,
  Rendering,
  RenderingDependencies,
  StoryPdf,
} from "./lib/types";
