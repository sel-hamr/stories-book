// A Remix starts a new Series from a Public Story's first public Chapter. Its text is recast in one
// pass from the stored text: each original child (by real name and listed spellings, never by
// Pseudonym, which may be an everyday word) becomes one of the remixer's children, in order; one
// left without a remixer's child keeps the name the public sees. The Secondary Characters too.
import { asc, eq } from "drizzle-orm";
import type { Children } from "../../children/index";
import type { Database } from "../../db/index";
import { storyPage, storySeries } from "../../db/schema";
import { MAX_SECONDARY_CHARACTERS, type Stories } from "../../stories/index";
import type { Chapter, PublicRow } from "./chapters";
import { type Recast, recast, sameName, shownName } from "./names";
import type { Library } from "./types";

export function createRemix(
  { db, stories, children }: { db: Database; stories: Stories; children: Children },
  visible: (seriesId: string) => Promise<{ row: PublicRow; chapters: Chapter[] } | null>,
) {
  /** The first Chapter's length when the Plan allows it, else the longest the Plan allows. */
  async function remixLength(accountId: string, first: Chapter) {
    const { lengths, balance } = await stories.choices(accountId);
    const allowed = lengths.find((entry) => entry.length === first.row.length) ?? lengths.at(-1);
    return allowed ? { ...allowed, balance: balance.total } : null;
  }

  const remixQuote: Library["remixQuote"] = async (accountId, seriesId) => {
    const first = (await visible(seriesId))?.chapters[0];
    return first ? remixLength(accountId, first) : null;
  };

  const remix: Library["remix"] = async (accountId, seriesId, input) => {
    const source = await visible(seriesId);
    const first = source?.chapters[0];
    if (!source || !first) return { kind: "not-found" };
    const names = first.cast.map((child) => source.row.names.find((n) => sameName(n.name, child)));
    const childIds = [...new Set(input.childIds ?? [])];
    // Each remixer's child takes an original child's place; there is no place for more.
    if (childIds.length > names.length || names.some((name) => !name)) {
      return { kind: "invalid", field: "children" };
    }
    const chosen = await remixLength(accountId, first);
    if (!chosen) return { kind: "invalid", field: "length" };
    const profiles = await children.list(accountId);
    const rules: Recast[] = names.flatMap((name, index) => {
      if (!name) return [];
      const to = profiles.find((child) => child.id === childIds[index])?.firstName;
      return [{ from: [name.name, ...name.spellings], to: to ?? shownName(name) }];
    });
    const pages = await db
      .select({ text: storyPage.text })
      .from(storyPage)
      .where(eq(storyPage.storyId, first.row.id))
      .orderBy(asc(storyPage.number));
    // Original children left without a remixer's child stay, in text only, by their shown name.
    const leftover = names
      .slice(childIds.length)
      .flatMap((name) => (name ? [shownName(name)] : []));
    const secondary = [
      ...leftover,
      ...first.row.secondaryCharacters.map((character) => recast(character, rules)),
    ].slice(0, MAX_SECONDARY_CHARACTERS);
    const [series] = await db
      .select({ origin: storySeries.remixOrigin })
      .from(storySeries)
      .where(eq(storySeries.id, seriesId));
    return stories.remix(
      accountId,
      { ...input, childIds, length: chosen.length },
      {
        seriesId,
        originSeriesId: series?.origin ?? seriesId,
        text: pages.map((page) => recast(page.text, rules)).join("\n\n"),
        theme: first.row.theme,
        tone: first.row.tone,
        readingLevel: first.row.readingLevel,
        secondaryCharacters: secondary,
      },
    );
  };

  return { remix, remixQuote };
}
