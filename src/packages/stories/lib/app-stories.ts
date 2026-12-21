// The app's Stories, built from env. Running a generation is the job runner's seam: for now it
// runs in-process after the response (`after()`), and a cron sweep resumes anything left behind.
// Cloudflare Queues replace both when the app moves to Cloudflare.
import { aiFromEnv } from "../../ai/index";
import { getBilling } from "../../billing/server";
import { getChildren } from "../../children/server";
import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { emailFromEnv } from "../../email/index";
import { createNotifications, type Notifications } from "../../notifications/index";
import { storageFromEnv } from "../../storage/index";
import { createStories, type Stories } from "./stories";

let appStories: Stories | undefined;
let appNotifications: Notifications | undefined;

/** The app's Stories, built on first use. */
export function getStories(): Stories {
  appStories ??= createStories({
    db: getDatabase(),
    clock: systemClock,
    billing: getBilling(),
    children: getChildren(),
    ai: aiFromEnv(),
    storage: storageFromEnv(),
    email: emailFromEnv(),
    appUrl: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  });
  return appStories;
}

/** The app's in-app notifications. */
export function getNotifications(): Notifications {
  appNotifications ??= createNotifications({ db: getDatabase(), clock: systemClock });
  return appNotifications;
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
