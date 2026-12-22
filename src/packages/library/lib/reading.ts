// The public library: browsing with filters, search and sort, reading a Public Story with the
// Pseudonyms in place, its illustrations, the sitemap, and a Remix's attribution.
import { and, asc, count, desc, eq, ilike, inArray, type SQL, sql } from "drizzle-orm";
import type { Database } from "../../db/index";
import { authUser, publicSeries, story, storyPage, storySeries } from "../../db/schema";
import type { Storage } from "../../storage/index";
import { imageTypeOf } from "../../stories/index";
import {
  castOf,
  display,
  hiddenOf,
  isVisible,
  type PublicRow,
  publicChapters,
  readyChapters,
  VISIBLE,
} from "./chapters";
import { recast } from "./names";
import type {
  Attribution,
  AttributionLink,
  Library,
  PublicCard,
  PublicStoryView,
  Viewer,
} from "./types";

export const PAGE_SIZE = 24;
const MAX_QUERY = 100;

/** Direct Remixes per Series: "most remixed" counts these. */
const remixCount = sql<number>`(select count(*)::int from ${storySeries} where ${storySeries.remixOf} = ${publicSeries.seriesId})`;

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

export function createReading({ db, storage }: { db: Database; storage: Storage }) {
  /** The Public Series with its owner's ban, whatever its state. */
  async function find(seriesId: string) {
    const [row] = await db
      .select({ series: publicSeries, banned: authUser.banned })
      .from(publicSeries)
      .innerJoin(authUser, eq(authUser.id, publicSeries.accountId))
      .where(eq(publicSeries.seriesId, seriesId));
    if (!row) return null;
    return { row: row.series, visible: isVisible(row.series, row.banned) };
  }

  /**
   * The Series when this viewer may read it: anyone if visible, else its owner; an Admin only while
   * it is published (an unpublished Story is private again: Admins see its metadata only).
   */
  async function readable(seriesId: string, viewer: Viewer = {}) {
    const found = await find(seriesId);
    if (!found) return null;
    const allowed =
      found.visible ||
      viewer.accountId === found.row.accountId ||
      (viewer.admin === true && found.row.published);
    return allowed ? found : null;
  }

  async function publicOf(row: PublicRow) {
    const chapters = (await readyChapters(db, [row.seriesId])).get(row.seriesId) ?? [];
    return publicChapters(chapters, row.names);
  }

  async function credit(seriesId: string | null): Promise<AttributionLink> {
    if (!seriesId) return null;
    const found = await find(seriesId);
    return found?.visible ? { seriesId, title: found.row.title } : null;
  }

  const attribution: Library["attribution"] = async (seriesId) => {
    const [row] = await db
      .select({ of: storySeries.remixOf, origin: storySeries.remixOrigin })
      .from(storySeries)
      .where(eq(storySeries.id, seriesId));
    if (!row?.of) return null;
    const origin = await credit(row.origin ?? row.of);
    if (row.origin === row.of || !row.origin) return { origin } satisfies Attribution;
    return { origin, parent: await credit(row.of) };
  };

  const browse: Library["browse"] = async (query) => {
    const filters: (SQL | undefined)[] = [VISIBLE];
    if (query.language) filters.push(eq(publicSeries.language, query.language));
    if (query.theme) filters.push(eq(publicSeries.theme, query.theme));
    if (query.tone) filters.push(eq(publicSeries.tone, query.tone));
    if (query.readingLevel) filters.push(eq(publicSeries.readingLevel, query.readingLevel));
    const q = query.q?.trim().slice(0, MAX_QUERY);
    if (q) filters.push(ilike(publicSeries.title, `%${escapeLike(q)}%`));
    const page = Math.max(1, Math.floor(query.page ?? 1));
    const order =
      query.sort === "remixed"
        ? [desc(remixCount), desc(publicSeries.publishedAt)]
        : [desc(publicSeries.publishedAt)];
    const rows = await db
      .select({ series: publicSeries, remixes: remixCount })
      .from(publicSeries)
      .innerJoin(authUser, eq(authUser.id, publicSeries.accountId))
      .where(and(...filters))
      .orderBy(...order, asc(publicSeries.seriesId))
      .limit(PAGE_SIZE + 1)
      .offset((page - 1) * PAGE_SIZE);
    const shown = rows.slice(0, PAGE_SIZE);
    const chapters = await readyChapters(
      db,
      shown.map((row) => row.series.seriesId),
    );
    const cards: PublicCard[] = [];
    for (const { series, remixes } of shown) {
      const open = publicChapters(chapters.get(series.seriesId) ?? [], series.names);
      const first = open[0];
      if (!first) continue;
      cards.push({
        ...shared(series),
        starring: display(series.names).starring(castOf(open)),
        chapters: open.length,
        remixes: Number(remixes),
        coverStoryId: first.row.id,
      });
    }
    return { cards, more: rows.length > PAGE_SIZE };
  };

  const shared = (series: PublicRow) => ({
    seriesId: series.seriesId,
    title: series.title,
    language: series.language,
    theme: series.theme,
    tone: series.tone,
    readingLevel: series.readingLevel,
    publishedAt: series.publishedAt,
  });

  const read: Library["read"] = async (seriesId, viewer = {}) => {
    const found = await readable(seriesId, viewer);
    if (!found) return null;
    const { row } = found;
    const open = await publicOf(row);
    const first = open[0];
    if (!first) return null;
    const { rules, starring } = display(row.names);
    const pages = await db
      .select()
      .from(storyPage)
      .where(
        inArray(
          storyPage.storyId,
          open.map((chapter) => chapter.row.id),
        ),
      )
      .orderBy(asc(storyPage.number));
    const [remixes] = await db
      .select({ total: count() })
      .from(storySeries)
      .where(eq(storySeries.remixOf, seriesId));
    return {
      ...shared(row),
      starring: starring(castOf(open)),
      chapters: open.length,
      remixes: remixes?.total ?? 0,
      mine: viewer.accountId === row.accountId,
      visible: found.visible,
      hidden: hiddenOf(row),
      length: first.row.length,
      illustrationStyle: first.row.illustrationStyle,
      attribution: await attribution(seriesId),
      remixPlaces: starring(first.cast),
      chapterList: open.map((chapter) => ({
        id: chapter.row.id,
        chapter: chapter.row.chapter,
        title: recast(chapter.row.title ?? "", rules),
        pages: pages
          .filter((page) => page.storyId === chapter.row.id)
          .map((page) => ({
            number: page.number,
            text: recast(page.text, rules),
            illustrated: page.imageKey !== null,
          })),
      })),
    } satisfies PublicStoryView;
  };

  const pageImage: Library["pageImage"] = async (seriesId, storyId, number, viewer = {}) => {
    const found = await readable(seriesId, viewer);
    if (!found) return null;
    if (!(await publicOf(found.row)).some((chapter) => chapter.row.id === storyId)) return null;
    const [page] = await db
      .select({ imageKey: storyPage.imageKey })
      .from(storyPage)
      .innerJoin(story, eq(story.id, storyPage.storyId))
      .where(
        and(eq(story.seriesId, seriesId), eq(story.id, storyId), eq(storyPage.number, number)),
      );
    if (!page?.imageKey) return null;
    const bytes = await storage.get(page.imageKey);
    if (!bytes) return null;
    return { type: imageTypeOf(bytes) ?? "application/octet-stream", bytes };
  };

  const listed: Library["listed"] = async () => {
    const rows = await db
      .select({ seriesId: publicSeries.seriesId, updatedAt: publicSeries.publishedAt })
      .from(publicSeries)
      .innerJoin(authUser, eq(authUser.id, publicSeries.accountId))
      .where(VISIBLE)
      .orderBy(desc(publicSeries.publishedAt))
      .limit(50_000);
    return rows;
  };

  return { find, publicOf, browse, read, pageImage, listed, attribution };
}
