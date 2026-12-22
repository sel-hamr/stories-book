// The app's Rendering, built from env. Narration runs like generation: in-process after the
// response (`after()`), and the generation cron sweep resumes any that stopped.
import { aiFromEnv } from "../../ai/index";
import { getBilling } from "../../billing/server";
import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { pdfFromEnv } from "../../pdf/index";
import { storageFromEnv } from "../../storage/index";
import { getStories } from "../../stories/server";
import { createRendering } from "./rendering";
import type { Rendering } from "./types";

let appRendering: Rendering | undefined;

/** The app's Rendering, built on first use. Chrome is looked up when a PDF is printed. */
export function getRendering(): Rendering {
  if (appRendering) return appRendering;
  appRendering = createRendering({
    db: getDatabase(),
    clock: systemClock,
    billing: getBilling(),
    storage: storageFromEnv(),
    stories: getStories(),
    pdf: { render: (request) => pdfFromEnv().render(request) },
    ai: aiFromEnv(),
  });
  return appRendering;
}

/** Records one Story's narration, logging instead of throwing (no one is waiting). */
export async function runNarration(storyId: string): Promise<void> {
  try {
    await getRendering().narrate(storyId);
  } catch (error) {
    console.error(`[narration] Story ${storyId} could not run`, error);
  }
}

/** Resumes every queued or interrupted narration, one after the other. */
export async function runUnfinishedNarrations(): Promise<number> {
  const ids = await getRendering().unfinishedNarrations();
  for (const id of ids) await runNarration(id);
  return ids.length;
}
