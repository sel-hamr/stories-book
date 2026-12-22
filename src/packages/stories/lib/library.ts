// Reading the library (grouped by Series) and deleting Stories. Deleting never refunds Credits.
import { and, asc, desc, eq, inArray, max } from "drizzle-orm";
import { story, storyChild, storyPage, storySeries } from "../../db/schema";
import { lockAccount, type StoryRow } from "./enqueue";
import { derivedKeys, imageTypeOf } from "./files";
import { PAGE_COUNTS } from "./options";
import type {
  PageImage,
  RemoveStoryResult,
  SeriesSummary,
  StoriesDependencies,
  StoryStart,
  StorySummary,
  StoryView,
} from "./types";

/** The stored story material as the Parent gave it. */
function storedStart(row: StoryRow): StoryStart {
  if (row.mode === "theme") return { mode: "theme", theme: row.theme ?? "" };
  if (row.mode === "own-text") return { mode: "own-text", text: row.prompt };
  return { mode: "prompt", prompt: row.prompt };
}

export function createLibrary({ db, storage }: Pick<StoriesDependencies, "db" | "storage">) {
  async function starringNames(storyIds: string[]): Promise<Map<string, string[]>> {
    const names = new Map<string, string[]>();
    if (storyIds.length === 0) return names;
    const rows = await db
      .select({ storyId: storyChild.storyId, firstName: storyChild.firstName })
      .from(storyChild)
      .where(inArray(storyChild.storyId, storyIds))
      .orderBy(asc(storyChild.position));
    for (const row of rows)
      names.set(row.storyId, [...(names.get(row.storyId) ?? []), row.firstName]);
    return names;
  }

  function summaryOf(row: StoryRow, starring: string[]): StorySummary {
    return {
      id: row.id,
      seriesId: row.seriesId,
      chapter: row.chapter,
      title: row.title,
      status: row.status,
      language: row.language,
      pageCount: PAGE_COUNTS[row.length],
      starring,
      createdAt: row.createdAt,
    };
  }

  async function summaries(accountId: string): Promise<StorySummary[]> {
    const rows = await db
      .select()
      .from(story)
      .where(eq(story.accountId, accountId))
      .orderBy(desc(story.createdAt), desc(story.id));
    const names = await starringNames(rows.map((row) => row.id));
    return rows.map((row) => summaryOf(row, names.get(row.id) ?? []));
  }

  /** The Account's Story row, or null when it is not theirs. */
  async function own(accountId: string, storyId: string): Promise<StoryRow | null> {
    const [row] = await db
      .select()
      .from(story)
      .where(and(eq(story.id, storyId), eq(story.accountId, accountId)));
    return row ?? null;
  }

  /** Whether the Series continues from this Story: its latest Chapter, and ready. */
  async function isContinuable(row: StoryRow): Promise<boolean> {
    if (row.status !== "ready") return false;
    const [last] = await db
      .select({ chapter: max(story.chapter) })
      .from(story)
      .where(eq(story.seriesId, row.seriesId));
    return last?.chapter === row.chapter;
  }

  /** Deletes stored files no remaining row names, Avatars shared across Chapters included. */
  async function deleteFiles(
    cast: { photoKey: string | null; avatarKey: string | null }[],
    pages: { imageKey: string | null }[],
  ): Promise<void> {
    const keys = [...cast.map((child) => child.photoKey), ...pages.map((page) => page.imageKey)];
    for (const key of keys) if (key) await storage.delete(key);
    const avatars = [
      ...new Set(cast.flatMap((child) => (child.avatarKey ? [child.avatarKey] : []))),
    ];
    if (avatars.length === 0) return;
    const stillUsed = await db
      .select({ avatarKey: storyChild.avatarKey })
      .from(storyChild)
      .where(inArray(storyChild.avatarKey, avatars));
    const kept = new Set(stillUsed.map((child) => child.avatarKey));
    for (const key of avatars) if (!kept.has(key)) await storage.delete(key);
  }

  /** The starring children of a Story, in order, with their Avatars. */
  const castOf = (storyId: string) =>
    db
      .select()
      .from(storyChild)
      .where(eq(storyChild.storyId, storyId))
      .orderBy(asc(storyChild.position));

  return {
    own,
    isContinuable,
    castOf,

    list: summaries,

    async library(accountId: string): Promise<SeriesSummary[]> {
      const series = new Map<string, StorySummary[]>();
      // Newest Story first, so a Series appears where its latest Chapter is.
      for (const summary of await summaries(accountId)) {
        series.set(summary.seriesId, [...(series.get(summary.seriesId) ?? []), summary]);
      }
      return [...series].map(([id, chapters]) => ({
        id,
        chapters: chapters.sort((a, b) => a.chapter - b.chapter),
      }));
    },

    async get(accountId: string, storyId: string): Promise<StoryView | null> {
      const row = await own(accountId, storyId);
      if (!row) return null;
      const [names, pages, continuable, cast] = await Promise.all([
        starringNames([row.id]),
        db
          .select()
          .from(storyPage)
          .where(eq(storyPage.storyId, row.id))
          .orderBy(asc(storyPage.number)),
        isContinuable(row),
        castOf(row.id),
      ]);
      return {
        ...summaryOf(row, names.get(row.id) ?? []),
        start: storedStart(row),
        readingLevel: row.readingLevel,
        length: row.length,
        illustrationStyle: row.illustrationStyle,
        tone: row.tone,
        secondaryCharacters: row.secondaryCharacters,
        starringProfileIds: cast.map((child) => child.childProfileId),
        hd: row.hd,
        credits: row.credits,
        costUsd: row.costUsd,
        continuable,
        pages: pages.map((page) => ({
          number: page.number,
          text: page.text,
          illustrated: page.imageKey !== null,
        })),
      };
    },

    async pageImage(accountId: string, storyId: string, number: number): Promise<PageImage | null> {
      const [row] = await db
        .select({ imageKey: storyPage.imageKey })
        .from(storyPage)
        .innerJoin(story, eq(story.id, storyPage.storyId))
        .where(
          and(eq(story.id, storyId), eq(story.accountId, accountId), eq(storyPage.number, number)),
        );
      if (!row?.imageKey) return null;
      const bytes = await storage.get(row.imageKey);
      if (!bytes) return null;
      return { type: imageTypeOf(bytes) ?? "application/octet-stream", bytes };
    },

    async remove(accountId: string, storyId: string): Promise<RemoveStoryResult> {
      const row = await own(accountId, storyId);
      if (!row) return { kind: "not-found" };
      // A generation still running would write into a deleted Story; let it finish first.
      if (row.status === "queued" || row.status === "generating") return { kind: "in-progress" };
      const [cast, pages] = await Promise.all([
        db.select().from(storyChild).where(eq(storyChild.storyId, row.id)),
        db.select().from(storyPage).where(eq(storyPage.storyId, row.id)),
      ]);
      await db.transaction(async (tx) => {
        // Not while a next Chapter is being queued from this one with its Avatars.
        await lockAccount(tx, accountId);
        await tx.delete(story).where(eq(story.id, row.id));
        const [left] = await tx
          .select({ id: story.id })
          .from(story)
          .where(eq(story.seriesId, row.seriesId))
          .limit(1);
        if (!left) await tx.delete(storySeries).where(eq(storySeries.id, row.seriesId));
      });
      await deleteFiles(cast, pages);
      for (const key of derivedKeys.all(row.id, pages.length)) await storage.delete(key);
      return { kind: "removed" };
    },
  };
}
