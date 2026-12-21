// The app's Stories, built from env. Running a generation is the job runner's seam: for now it
// runs in-process after the response (`after()`), and a cron sweep resumes anything left behind.
// Cloudflare Queues replace both when the app moves to Cloudflare.
import { aiFromEnv } from "../../ai/index";
import { getBilling } from "../../billing/server";
import { getChildren } from "../../children/server";
import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { emailFromEnv } from "../../email/index";
import { storageFromEnv } from "../../storage/index";
import { createStories } from "./stories";
import type { Stories } from "./types";

let appStories: Stories | undefined;

/** The app's Stories, built on first use. */
export function getStories(): Stories {
  if (appStories) return appStories;
  const appUrl = process.env.BETTER_AUTH_URL;
  if (!appUrl) throw new Error("BETTER_AUTH_URL must be set: Story emails link to the app.");
  appStories = createStories({
    db: getDatabase(),
    clock: systemClock,
    billing: getBilling(),
    children: getChildren(),
    ai: aiFromEnv(),
    storage: storageFromEnv(),
    email: emailFromEnv(),
    appUrl,
  });
  return appStories;
}

/** Runs one Story's generation, logging instead of throwing (it runs with no one waiting). */
export async function runGeneration(storyId: string): Promise<void> {
  try {
    await getStories().generate(storyId);
  } catch (error) {
    console.error(`[generation] Story ${storyId} could not run`, error);
  }
}

/** Resumes every queued or interrupted Story, one after the other. */
export async function runUnfinishedGenerations(): Promise<number> {
  const ids = await getStories().unfinished();
  for (const id of ids) await runGeneration(id);
  return ids.length;
}
