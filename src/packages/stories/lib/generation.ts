import { and, asc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { Ai } from "../../ai/index";
import type { Billing } from "../../billing/index";
import { type CatalogueKind, createCatalogue } from "../../catalogue/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { story, storyChild, storyPage } from "../../db/schema";
import type { Email } from "../../email/index";
import { contactOf } from "../../identity/contact";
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

/** How long a runner owns a generation without progress before another may take it over. */
const LEASE_MS = 15 * 60_000;

/** Another runner took the Story over: this one stops without touching its outcome. */
class LeaseLost extends Error {}

type StoryRow = typeof story.$inferSelect;

export function createGeneration(deps: GenerationDependencies) {
  const { db, clock, billing, ai, storage, email, appUrl } = deps;
  const notifications = createNotifications({ db, clock });
  const catalogue = createCatalogue({ db });

  /** What the AI is told for a catalogue item, retired or not; its id when it has vanished. */
  const promptOf = async (kind: CatalogueKind, id: string) =>
    (await catalogue.find(kind, id))?.prompt ?? id;
  const leaseEnd = () => new Date(clock.now().getTime() + LEASE_MS);

  /** Takes the Story for a new runner, unless it is finished or another runner holds it. */
  async function claim(storyId: string): Promise<StoryRow | null> {
    const [row] = await db
      .update(story)
      .set({ status: "generating", leaseUntil: leaseEnd(), leaseToken: crypto.randomUUID() })
      .where(
        and(
          eq(story.id, storyId),
          inArray(story.status, ["queued", "generating"]),
          or(isNull(story.leaseUntil), lt(story.leaseUntil, clock.now())),
        ),
      )
      .returning();
    return row ?? null;
  }

  const held = (row: StoryRow) =>
    and(
      eq(story.id, row.id),
      eq(story.status, "generating"),
      eq(story.leaseToken, row.leaseToken ?? ""),
    );

  /** Extends this runner's lease before each step; throws when another runner took over. */
  async function renew(row: StoryRow): Promise<void> {
    const renewed = await db
      .update(story)
      .set({ leaseUntil: leaseEnd() })
      .where(held(row))
      .returning({ id: story.id });
    if (renewed.length === 0) throw new LeaseLost();
  }

  async function addCost(storyId: string, costUsd: number | null): Promise<void> {
    if (!costUsd) return;
    await db
      .update(story)
      .set({ costUsd: sql`${story.costUsd} + ${costUsd}` })
      .where(eq(story.id, storyId));
  }

  /**
   * One AI step, tried up to MAX_ATTEMPTS times. The cost of every answered call is recorded, even
   * when its answer is then rejected; a call that errors reports no cost.
   */
  async function attempt<R extends { costUsd: number | null }, T>(
    row: StoryRow,
    call: () => Promise<R>,
    read: (result: R) => T | Promise<T>,
  ): Promise<T> {
    let lastError: unknown;
    for (let tries = 0; tries < MAX_ATTEMPTS; tries += 1) {
      await renew(row);
      try {
        const result = await call();
        await addCost(row.id, result.costUsd);
        return await read(result);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  }

  // HD when the Plan allowed it at creation.
  const draw = (row: StoryRow, prompt: string, references: string[]) =>
    attempt(
      row,
      () => ai.generateImage({ prompt, references, quality: row.hd ? "hd" : "standard" }),
      (result) => bytesOf(result.image),
    );

  const starringOf = (storyId: string) =>
    db
      .select()
      .from(storyChild)
      .where(eq(storyChild.storyId, storyId))
      .orderBy(asc(storyChild.position));

  type Starring = Awaited<ReturnType<typeof starringOf>>;

  /** One Avatar per starring child, each photo deleted as soon as its Avatar is stored. */
  async function deriveAvatars(row: StoryRow, starring: Starring): Promise<string[]> {
    const avatars: string[] = [];
    for (const child of starring) {
      let avatarKey = child.avatarKey;
      if (!avatarKey) {
        const photo = child.photoKey ? await storage.get(child.photoKey) : null;
        if (!photo) throw new Error(`The photo of ${child.firstName} is missing`);
        const style = await promptOf("style", row.illustrationStyle);
        const image = await draw(row, avatarPrompt(style, child.firstName), [toDataUrl(photo)]);
        avatarKey = storageKeys.avatar(row.id, child.position);
        await storage.put(avatarKey, image);
        await db
          .update(storyChild)
          .set({ avatarKey })
          .where(and(eq(storyChild.storyId, row.id), eq(storyChild.position, child.position)));
      }
      await deletePhoto(row.id, child);
      const avatar = await storage.get(avatarKey);
      if (!avatar) throw new Error(`The Avatar of ${child.firstName} is missing`);
      avatars.push(toDataUrl(avatar));
    }
    return avatars;
  }

  // The file goes first: a crash in between leaves a reference to nothing, never a kept photo.
  async function deletePhoto(storyId: string, child: Starring[number]): Promise<void> {
    if (!child.photoKey) return;
    await storage.delete(child.photoKey);
    await db
      .update(storyChild)
      .set({ photoKey: null })
      .where(and(eq(storyChild.storyId, storyId), eq(storyChild.position, child.position)));
  }

  /** The text of the Series' ready Chapters before this one, oldest first. */
  async function earlierChapters(row: StoryRow): Promise<{ title: string; text: string }[]> {
    const pages = await db
      .select({ storyId: story.id, title: story.title, text: storyPage.text })
      .from(story)
      .innerJoin(storyPage, eq(storyPage.storyId, story.id))
      .where(
        and(
          eq(story.seriesId, row.seriesId),
          lt(story.chapter, row.chapter),
          eq(story.status, "ready"),
        ),
      )
      .orderBy(asc(story.chapter), asc(storyPage.number));
    const chapters = new Map<string, { title: string; text: string }>();
    for (const page of pages) {
      const chapter = chapters.get(page.storyId) ?? { title: page.title ?? "", text: "" };
      chapter.text = chapter.text ? `${chapter.text}\n${page.text}` : page.text;
      chapters.set(page.storyId, chapter);
    }
    return [...chapters.values()];
  }

  async function writeText(row: StoryRow, starring: Starring): Promise<void> {
    const [written] = await db
      .select()
      .from(storyPage)
      .where(eq(storyPage.storyId, row.id))
      .limit(1);
    if (written) return;
    const pageCount = PAGE_COUNTS[row.length];
    const previous = await earlierChapters(row);
    const request = storyRequest({
      ...row,
      theme: row.mode === "theme" && row.theme ? await promptOf("theme", row.theme) : null,
      tone: await promptOf("tone", row.tone),
      pageCount,
      children: starring,
      previous,
    });
    const generated = await attempt(
      row,
      () => ai.generateText({ system: SYSTEM_PROMPT, prompt: request }),
      (result) => parseStory(result.text, pageCount),
    );
    await renew(row);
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
    const style = await promptOf("style", row.illustrationStyle);
    for (const page of pages) {
      const image = await draw(
        row,
        pagePrompt(style, page.illustration, names, row.secondaryCharacters),
        avatars,
      );
      const imageKey = storageKeys.page(row.id, page.number);
      await storage.put(imageKey, image);
      await db
        .update(storyPage)
        .set({ imageKey })
        .where(and(eq(storyPage.storyId, row.id), eq(storyPage.number, page.number)));
    }
  }

  /** Ends the generation if this runner still holds it. False when another runner took over. */
  async function settle(row: StoryRow, outcome: Partial<StoryRow>): Promise<boolean> {
    const settled = await db
      .update(story)
      .set({ ...outcome, finishedAt: clock.now(), leaseUntil: null, leaseToken: null })
      .where(held(row))
      .returning({ id: story.id });
    return settled.length > 0;
  }

  async function finish(row: StoryRow, names: string[]): Promise<void> {
    if (!(await settle(row, { status: "ready" }))) return;
    await notifications.add(row.accountId, "story-ready", row.id);
    const [done] = await db.select({ title: story.title }).from(story).where(eq(story.id, row.id));
    const parent = await contactOf(db, row.accountId);
    if (!parent) return;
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
    for (const child of await starringOf(row.id)) await deletePhoto(row.id, child);
    const failure = error instanceof Error ? error.message : String(error);
    if (!(await settle(row, { status: "failed", failure }))) return;
    await billing.refund(row.spendId, `story:${row.id}:failed`);
    await notifications.add(row.accountId, "story-failed", row.id);
    const parent = await contactOf(db, row.accountId);
    if (!parent) return;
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
      const starring = await starringOf(row.id);
      const names = starring.map((child) => child.firstName);
      try {
        const avatars = await deriveAvatars(row, starring);
        await writeText(row, starring);
        await illustrate(row, avatars, names);
      } catch (error) {
        if (error instanceof LeaseLost) return;
        await fail(row, error);
        return;
      }
      await finish(row, names);
    },
  };
}
