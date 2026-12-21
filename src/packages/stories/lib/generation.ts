import { and, asc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { Ai } from "../../ai/index";
import type { Billing } from "../../billing/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { authUser, story, storyChild, storyPage } from "../../db/schema";
import type { Email } from "../../email/index";
import { createNotifications } from "../../notifications/index";
import type { Storage } from "../../storage/index";
import { storyFailedMessage, storyReadyMessage } from "./emails";
import { bytesOf, storageKeys, toDataUrl } from "./files";
import { MAX_ATTEMPTS, PAGE_COUNTS } from "./options";
import { avatarPrompt, pagePrompt, parseStory, SYSTEM_PROMPT, storyRequest } from "./prompts";

export interface GenerationDependencies {
  db: Database;
  clock: Clock;
  billing: Billing;
  ai: Ai;
  storage: Storage;
  email: Email;
  appUrl: string;
}

/** How long one runner owns a generation before another may take it over (a crashed runner). */
const LEASE_MS = 15 * 60_000;

type StoryRow = typeof story.$inferSelect;

export function createGeneration({
  db,
  clock,
  billing,
  ai,
  storage,
  email,
  appUrl,
}: GenerationDependencies) {
  const notifications = createNotifications({ db, clock });

  /** Takes the Story for this runner, unless it is finished or another runner holds it. */
  async function claim(storyId: string): Promise<StoryRow | null> {
    const now = clock.now();
    const [row] = await db
      .update(story)
      .set({ status: "generating", leaseUntil: new Date(now.getTime() + LEASE_MS) })
      .where(
        and(
          eq(story.id, storyId),
          inArray(story.status, ["queued", "generating"]),
          or(isNull(story.leaseUntil), lt(story.leaseUntil, now)),
        ),
      )
      .returning();
    return row ?? null;
  }

  async function addCost(storyId: string, costUsd: number | null): Promise<void> {
    if (!costUsd) return;
    await db
      .update(story)
      .set({ costUsd: sql`${story.costUsd} + ${costUsd}` })
      .where(eq(story.id, storyId));
  }

  /** One AI step, tried up to MAX_ATTEMPTS times. Every attempt's reported cost is recorded. */
  async function attempt<T>(
    storyId: string,
    step: () => Promise<{ value: T; costUsd: number | null }>,
  ) {
    let lastError: unknown;
    for (let tries = 0; tries < MAX_ATTEMPTS; tries += 1) {
      try {
        const { value, costUsd } = await step();
        await addCost(storyId, costUsd);
        return value;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  }

  async function deriveAvatars(row: StoryRow): Promise<string[]> {
    const starring = await db
      .select()
      .from(storyChild)
      .where(eq(storyChild.storyId, row.id))
      .orderBy(asc(storyChild.position));
    const avatars: string[] = [];
    for (const child of starring) {
      let avatarKey = child.avatarKey;
      if (!avatarKey) {
        const photo = child.photoKey ? await storage.get(child.photoKey) : null;
        if (!photo) throw new Error(`The photo of ${child.firstName} is missing`);
        const image = await attempt(row.id, async () => {
          const result = await ai.generateImage({
            prompt: avatarPrompt(row.illustrationStyle, child.firstName),
            references: [toDataUrl(photo)],
          });
          return { value: await bytesOf(result.image), costUsd: result.costUsd };
        });
        avatarKey = storageKeys.avatar(row.id, child.position);
        await storage.put(avatarKey, image);
        await db
          .update(storyChild)
          .set({ avatarKey, photoKey: null })
          .where(and(eq(storyChild.storyId, row.id), eq(storyChild.position, child.position)));
      }
      if (child.photoKey) await storage.delete(child.photoKey);
      const avatar = await storage.get(avatarKey);
      if (!avatar) throw new Error(`The Avatar of ${child.firstName} is missing`);
      avatars.push(toDataUrl(avatar));
    }
    return avatars;
  }

  async function writeText(row: StoryRow): Promise<void> {
    const written = await db
      .select({ number: storyPage.number })
      .from(storyPage)
      .where(eq(storyPage.storyId, row.id));
    if (written.length > 0) return;
    const starring = await db
      .select()
      .from(storyChild)
      .where(eq(storyChild.storyId, row.id))
      .orderBy(asc(storyChild.position));
    const pageCount = PAGE_COUNTS[row.length];
    const generated = await attempt(row.id, async () => {
      const result = await ai.generateText({
        system: SYSTEM_PROMPT,
        prompt: storyRequest({
          prompt: row.prompt,
          pageCount,
          readingLevel: row.readingLevel,
          tone: row.tone,
          language: row.language,
          children: starring,
        }),
      });
      return { value: parseStory(result.text, pageCount), costUsd: result.costUsd };
    });
    await db.transaction(async (tx) => {
      await tx.update(story).set({ title: generated.title }).where(eq(story.id, row.id));
      await tx
        .insert(storyPage)
        .values(
          generated.pages.map((page, index) => ({ storyId: row.id, number: index + 1, ...page })),
        );
    });
  }

  async function illustrate(row: StoryRow, avatars: string[], names: string[]): Promise<void> {
    const pages = await db
      .select()
      .from(storyPage)
      .where(and(eq(storyPage.storyId, row.id), isNull(storyPage.imageKey)))
      .orderBy(asc(storyPage.number));
    for (const page of pages) {
      const image = await attempt(row.id, async () => {
        const result = await ai.generateImage({
          prompt: pagePrompt(row.illustrationStyle, page.illustration, names),
          references: avatars,
        });
        return { value: await bytesOf(result.image), costUsd: result.costUsd };
      });
      const imageKey = storageKeys.page(row.id, page.number);
      await storage.put(imageKey, image);
      await db
        .update(storyPage)
        .set({ imageKey })
        .where(and(eq(storyPage.storyId, row.id), eq(storyPage.number, page.number)));
    }
  }

  async function parentOf(accountId: string) {
    const [parent] = await db
      .select({ email: authUser.email, name: authUser.name })
      .from(authUser)
      .where(eq(authUser.id, accountId));
    if (!parent) throw new Error(`Account ${accountId} not found`);
    return parent;
  }

  async function finish(row: StoryRow, names: string[]): Promise<void> {
    const [done] = await db
      .update(story)
      .set({ status: "ready", finishedAt: clock.now(), leaseUntil: null })
      .where(eq(story.id, row.id))
      .returning({ title: story.title });
    await notifications.add(row.accountId, "story-ready", row.id);
    const parent = await parentOf(row.accountId);
    await email.send(
      storyReadyMessage({
        to: parent.email,
        name: parent.name,
        locale: row.language,
        title: done?.title ?? "",
        names,
        url: `${appUrl}/stories/${row.id}`,
      }),
    );
  }

  async function fail(row: StoryRow, error: unknown): Promise<void> {
    console.error(`[generation] Story ${row.id} failed`, error);
    // A photo is never kept past its Story's generation, even when it fails.
    const photos = await db
      .select({ photoKey: storyChild.photoKey })
      .from(storyChild)
      .where(eq(storyChild.storyId, row.id));
    for (const { photoKey } of photos) if (photoKey) await storage.delete(photoKey);
    await db.update(storyChild).set({ photoKey: null }).where(eq(storyChild.storyId, row.id));
    await db
      .update(story)
      .set({
        status: "failed",
        failure: error instanceof Error ? error.message : String(error),
        finishedAt: clock.now(),
        leaseUntil: null,
      })
      .where(eq(story.id, row.id));
    await billing.refund(row.spendId, `story:${row.id}:failed`);
    await notifications.add(row.accountId, "story-failed", row.id);
    const parent = await parentOf(row.accountId);
    await email.send(
      storyFailedMessage({
        to: parent.email,
        name: parent.name,
        locale: row.language,
        credits: row.credits,
        url: `${appUrl}/stories`,
      }),
    );
  }

  return {
    async run(storyId: string): Promise<void> {
      const row = await claim(storyId);
      if (!row) return;
      const names = (
        await db
          .select({ firstName: storyChild.firstName })
          .from(storyChild)
          .where(eq(storyChild.storyId, row.id))
          .orderBy(asc(storyChild.position))
      ).map((child) => child.firstName);
      try {
        const avatars = await deriveAvatars(row);
        await writeText(row);
        await illustrate(row, avatars, names);
      } catch (error) {
        await fail(row, error);
        return;
      }
      await finish(row, names);
    },
  };
}
