"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { StoryLength } from "../../packages/billing/index";
import { currentAccount } from "../../packages/identity/server";
import { getNotifications } from "../../packages/notifications/server";
import type { ReadingLevel, StoryLanguage } from "../../packages/stories/index";
import { getStories, runGeneration } from "../../packages/stories/server";
import type { NewStoryState } from "../../packages/story-pages/index";

async function signedInId(): Promise<string> {
  const account = await currentAccount();
  if (!account) throw new Error("Not signed in");
  return account.id;
}

/** Creates a Story from the form, then generates it in the background after the response. */
export async function createStory(
  _state: NewStoryState,
  formData: FormData,
): Promise<NewStoryState> {
  const accountId = await signedInId();
  const field = (name: string) => String(formData.get(name) ?? "");
  const childIds = formData.getAll("childIds").map(String);
  const photos: Record<string, Uint8Array> = {};
  for (const id of childIds) {
    const file = formData.get(`photo-${id}`);
    if (file instanceof File && file.size > 0)
      photos[id] = new Uint8Array(await file.arrayBuffer());
  }
  const readingLevel = field("readingLevel");
  const result = await getStories().create(accountId, {
    prompt: field("prompt"),
    childIds,
    photos,
    transferConsent: field("transferConsent") === "yes",
    length: field("length") as StoryLength,
    readingLevel: readingLevel === "auto" ? undefined : (readingLevel as ReadingLevel),
    illustrationStyle: field("illustrationStyle"),
    tone: field("tone"),
    language: field("language") as StoryLanguage,
  });
  if (result.kind !== "created") {
    return { error: result.kind === "invalid" ? result.field : result.kind };
  }
  after(() => runGeneration(result.storyId));
  redirect(`/stories/${result.storyId}`);
}

/** Marks the signed-in Parent's notifications read. */
export async function markNotificationsRead(): Promise<void> {
  await getNotifications().markAllRead(await signedInId());
  refresh();
}
