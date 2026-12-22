// What of a published Series is public: the ready Chapters whose whole cast the publishing consent
// named, shown with the Pseudonyms in place. Shared by publishing, reading, Reports and Remix.
import { and, asc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import type { Database } from "../../db/index";
import { authUser, type PublicName, publicSeries, story, storyChild } from "../../db/schema";
import { displayRules, sameName, shownName } from "./names";

export type StoryRow = typeof story.$inferSelect;
export type PublicRow = typeof publicSeries.$inferSelect;

/** In the library: published, not hidden, owner not banned. Needs the owner (authUser) joined. */
export const VISIBLE: SQL = and(
  eq(publicSeries.published, true),
  isNull(publicSeries.hiddenAt),
  eq(authUser.banned, false),
) as SQL;

export interface Chapter {
  row: StoryRow;
  /** The cast's first names, in order. */
  cast: string[];
}

/** Ready Chapters of these Series, in order, each with its cast. */
export async function readyChapters(
  db: Database,
  seriesIds: string[],
): Promise<Map<string, Chapter[]>> {
  const bySeries = new Map<string, Chapter[]>();
  if (seriesIds.length === 0) return bySeries;
  const rows = await db
    .select()
    .from(story)
    .where(and(inArray(story.seriesId, seriesIds), eq(story.status, "ready")))
    .orderBy(asc(story.chapter));
  const cast = rows.length
    ? await db
        .select({ storyId: storyChild.storyId, firstName: storyChild.firstName })
        .from(storyChild)
        .where(
          inArray(
            storyChild.storyId,
            rows.map((row) => row.id),
          ),
        )
        .orderBy(asc(storyChild.position))
    : [];
  for (const row of rows) {
    const chapter = {
      row,
      cast: cast.filter((child) => child.storyId === row.id).map((child) => child.firstName),
    };
    bySeries.set(row.seriesId, [...(bySeries.get(row.seriesId) ?? []), chapter]);
  }
  return bySeries;
}

/** The children's first names across these Chapters, each once, in order of appearance. */
export function castOf(chapters: readonly Chapter[]): string[] {
  const names: string[] = [];
  for (const chapter of chapters) {
    for (const name of chapter.cast) if (!names.some((n) => sameName(n, name))) names.push(name);
  }
  return names;
}

/** The Chapters the consent covers: a Chapter starring a child it didn't name stays private. */
export const publicChapters = (chapters: readonly Chapter[], names: readonly PublicName[]) =>
  chapters.filter((chapter) =>
    chapter.cast.every((child) => names.some((name) => sameName(name.name, child))),
  );

/** How the public sees a text: each child by Pseudonym or real first name. */
export function display(names: readonly PublicName[]) {
  const rules = displayRules(names);
  return {
    rules,
    starring: (cast: readonly string[]) =>
      cast.map((child) => {
        const name = names.find((n) => sameName(n.name, child));
        return name ? shownName(name) : child;
      }),
  };
}

/** `VISIBLE` for one row already read with its owner's ban. */
export const isVisible = (row: PublicRow, ownerBanned: boolean) =>
  row.published && !row.hiddenAt && !ownerBanned;

/** How a Series was hidden, as its owner and readers are told: an Admin's reason, never a reporter's. */
export const hiddenOf = (row: PublicRow) =>
  row.hiddenAt
    ? {
        by: row.hiddenBy ?? ("admin" as const),
        reason: row.hiddenBy === "admin" ? row.hiddenReason : null,
      }
    : null;

/** The visible Public Series of these ids, with their owner. */
export async function visibleSeries(db: Database, seriesIds: string[]): Promise<PublicRow[]> {
  if (seriesIds.length === 0) return [];
  const rows = await db
    .select({ series: publicSeries })
    .from(publicSeries)
    .innerJoin(authUser, eq(authUser.id, publicSeries.accountId))
    .where(and(inArray(publicSeries.seriesId, seriesIds), VISIBLE));
  return rows.map((row) => row.series);
}
