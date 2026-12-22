"use server";

import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { StoryLength } from "../../packages/billing/index";
import { currentAccount } from "../../packages/identity/server";
import type { NameChoice, ReportReason } from "../../packages/library/index";
import { getLibrary } from "../../packages/library/server";
import type { PublishState, ReportState } from "../../packages/library-pages/index";
import type { StoryLanguage } from "../../packages/stories/index";
import { runGeneration } from "../../packages/stories/server";
import type { NewStoryState } from "../../packages/story-pages/index";

async function signedInId(): Promise<string> {
  const account = await currentAccount();
  if (!account) throw new Error("Not signed in");
  return account.id;
}

/**
 * Who reports, for counting distinct reporters and the rate limit: the Account, or a hash of the
 * visitor's address and browser (the address itself is never stored).
 */
async function reporterKey(): Promise<string> {
  const account = await currentAccount();
  if (account) return `account:${account.id}`;
  const request = await headers();
  const address =
    request.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.get("x-real-ip") ?? "";
  const salt = process.env.BETTER_AUTH_SECRET ?? "";
  const hash = createHash("sha256")
    .update(`${salt}|${address}|${request.get("user-agent") ?? ""}`)
    .digest("hex");
  return `visitor:${hash.slice(0, 32)}`;
}

export async function reportStory(
  seriesId: string,
  _state: ReportState,
  formData: FormData,
): Promise<ReportState> {
  const result = await getLibrary().report(
    seriesId,
    String(formData.get("reason") ?? "") as ReportReason,
    String(formData.get("note") ?? ""),
    await reporterKey(),
  );
  return { result };
}

/** Remixes the Public Story, then generates it in the background and opens it. */
export async function remixStory(
  seriesId: string,
  _state: NewStoryState,
  formData: FormData,
): Promise<NewStoryState> {
  const accountId = await signedInId();
  const childIds = formData.getAll("childIds").map(String);
  const photos: Record<string, Uint8Array> = {};
  for (const id of childIds) {
    const file = formData.get(`photo-${id}`);
    if (file instanceof File && file.size > 0)
      photos[id] = new Uint8Array(await file.arrayBuffer());
  }
  const result = await getLibrary().remix(accountId, seriesId, {
    childIds,
    photos,
    transferConsent: formData.get("transferConsent") === "yes",
    length: String(formData.get("length") ?? "") as StoryLength,
    illustrationStyle: String(formData.get("illustrationStyle") ?? ""),
    language: String(formData.get("language") ?? "") as StoryLanguage,
  });
  if (result.kind === "created") {
    after(() => runGeneration(result.storyId));
    redirect(`/stories/${result.storyId}`);
  }
  if (result.kind === "not-found") return { error: "not-found" };
  return { error: result.kind === "invalid" ? result.field : result.kind };
}

/** Publishes the Series from the publish drawer's `shownAs-<i>`, `pseudonym-<i>`, `spellings-<i>`. */
export async function publishSeries(
  seriesId: string,
  count: number,
  _state: PublishState,
  formData: FormData,
): Promise<PublishState> {
  const accountId = await signedInId();
  const names: NameChoice[] = Array.from({ length: count }, (_, index) => ({
    shownAs: formData.get(`shownAs-${index}`) === "real" ? "real" : "pseudonym",
    pseudonym: String(formData.get(`pseudonym-${index}`) ?? ""),
    spellings: String(formData.get(`spellings-${index}`) ?? "")
      .split(",")
      .map((spelling) => spelling.trim())
      .filter(Boolean),
  }));
  const result = await getLibrary().publish(accountId, seriesId, {
    names,
    consent: formData.get("consent") === "yes",
  });
  if (result.kind !== "published") return { error: result.kind };
  refresh();
  return {};
}

export async function unpublishSeries(seriesId: string): Promise<void> {
  await getLibrary().unpublish(await signedInId(), seriesId);
  refresh();
}
