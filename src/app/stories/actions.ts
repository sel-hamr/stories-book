"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { StoryLength } from "../../packages/billing/index";
import { currentAccount } from "../../packages/identity/server";
import { getNotifications } from "../../packages/notifications/server";
import type { AddNarrationResult } from "../../packages/rendering/index";
import { getRendering, runNarration } from "../../packages/rendering/server";
import type {
  ContinueResult,
  ReadingLevel,
  RemoveStoryResult,
  StoryLanguage,
  StoryStart,
} from "../../packages/stories/index";
import { getStories, runGeneration } from "../../packages/stories/server";
import type { NewStoryState } from "../../packages/story-pages/index";

async function signedInId(): Promise<string> {
  const account = await currentAccount();
  if (!account) throw new Error("Not signed in");
  return account.id;
}

function fieldsOf(formData: FormData) {
  return (name: string) => String(formData.get(name) ?? "");
}

/** One photo per listed child, from the `photo-<id>` file inputs. */
async function photosOf(formData: FormData, childIds: string[]) {
  const photos: Record<string, Uint8Array> = {};
  for (const id of childIds) {
    const file = formData.get(`photo-${id}`);
    if (file instanceof File && file.size > 0)
      photos[id] = new Uint8Array(await file.arrayBuffer());
  }
  return photos;
}

function readingLevelOf(value: string): ReadingLevel | undefined {
  return value === "auto" || value === "" ? undefined : (value as ReadingLevel);
}

/** The non-empty `secondaryCharacters` inputs. */
function secondaryOf(formData: FormData): string[] {
  return formData
    .getAll("secondaryCharacters")
    .map(String)
    .filter((character) => character.trim() !== "");
}

/** `startMode` picks the Theme (`theme`), the prompt (`prompt`) or the own text (`ownText`). */
function startOf(field: (name: string) => string): StoryStart {
  const mode = field("startMode");
  if (mode === "theme") return { mode, theme: field("theme") as never };
  if (mode === "own-text") return { mode, text: field("ownText") };
  return { mode: "prompt", prompt: field("prompt") };
}

/** Generates a queued Story in the background after the response, and opens it. */
function open(storyId: string): never {
  after(() => runGeneration(storyId));
  redirect(`/stories/${storyId}`);
}

type NotQueued = Exclude<ContinueResult, { kind: "created" }>;

/** Why a Story wasn't queued, as a form error. */
const errorOf = (result: NotQueued): NewStoryState["error"] =>
  result.kind === "invalid" ? result.field : result.kind;

/** Creates a Story from the form, then generates it in the background after the response. */
export async function createStory(
  _state: NewStoryState,
  formData: FormData,
): Promise<NewStoryState> {
  const accountId = await signedInId();
  const field = fieldsOf(formData);
  const childIds = formData.getAll("childIds").map(String);
  const result = await getStories().create(accountId, {
    start: startOf(field),
    childIds,
    photos: await photosOf(formData, childIds),
    transferConsent: field("transferConsent") === "yes",
    length: field("length") as StoryLength,
    readingLevel: readingLevelOf(field("readingLevel")),
    illustrationStyle: field("illustrationStyle"),
    tone: field("tone"),
    language: field("language") as StoryLanguage,
    secondaryCharacters: secondaryOf(formData),
  });
  if (result.kind === "created") open(result.storyId);
  return { error: errorOf(result) };
}

/**
 * Continues the Series of `storyId` with the next Chapter. Children in `addChildIds` join the cast
 * with their photo; Style, Tone and Language are inherited.
 */
export async function continueStory(
  storyId: string,
  _state: NewStoryState,
  formData: FormData,
): Promise<NewStoryState> {
  const accountId = await signedInId();
  const field = fieldsOf(formData);
  const addChildIds = formData.getAll("addChildIds").map(String);
  const result = await getStories().continue(accountId, storyId, {
    prompt: field("prompt"),
    length: field("length") as StoryLength,
    readingLevel: readingLevelOf(field("readingLevel")),
    addChildIds,
    photos: await photosOf(formData, addChildIds),
    transferConsent: field("transferConsent") === "yes",
    secondaryCharacters: secondaryOf(formData),
  });
  if (result.kind === "created") open(result.storyId);
  return { error: errorOf(result) };
}

/** Deletes a finished Story (never refunded) and goes back to the library, or says why not. */
export async function deleteStory(
  storyId: string,
): Promise<Exclude<RemoveStoryResult, { kind: "removed" }>> {
  const result = await getStories().remove(await signedInId(), storyId);
  if (result.kind === "removed") redirect("/stories");
  return result;
}

/** Marks the signed-in Parent's notifications read. */
export async function markNotificationsRead(): Promise<void> {
  await getNotifications().markAllRead(await signedInId());
  refresh();
}

/** Adds narration to a finished Story (Pro, paid in Credits) and records it after the response. */
export async function addNarration(
  storyId: string,
): Promise<Exclude<AddNarrationResult, { kind: "queued" }> | { kind: "queued" }> {
  const result = await getRendering().addNarration(await signedInId(), storyId);
  if (result.kind === "queued") {
    after(() => runNarration(storyId));
    refresh();
    return { kind: "queued" };
  }
  return result;
}
