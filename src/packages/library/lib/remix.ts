// A Remix starts a new Series from a Public Story's first public Chapter: its text as the public
// reads it, each starring child recast to one of the remixer's children, in order.
import { asc, eq } from "drizzle-orm";
import type { Children } from "../../children/index";
import type { Database } from "../../db/index";
import { storyPage, storySeries } from "../../db/schema";
import { MAX_SECONDARY_CHARACTERS, type Stories } from "../../stories/index";
import { display, type PublicRow, type publicChapters } from "./chapters";
import { recast } from "./names";
import type { Library } from "./types";

type Chapters = ReturnType<typeof publicChapters>;

export function createRemix(
  { db, stories, children }: { db: Database; stories: Stories; children: Children },
  visible: (seriesId: string) => Promise<{ row: PublicRow; chapters: Chapters } | null>,
) {
  const remix: Library["remix"] = async (accountId, seriesId, input) => {
    const source = await visible(seriesId);
    const first = source?.chapters[0];
    if (!source || !first) return { kind: "not-found" };
    const shown = display(source.row.names).starring(first.cast);
    const childIds = [...new Set(input.childIds ?? [])];
    // Each remixer's child takes an original child's place; there is no place for more.
    if (childIds.length > shown.length) return { kind: "invalid", field: "children" };
    const profiles = await children.list(accountId);
    const newNames = childIds.map((id) => profiles.find((child) => child.id === id)?.firstName);
    const { rules } = display(source.row.names);
    const pages = await db
      .select({ text: storyPage.text })
      .from(storyPage)
      .where(eq(storyPage.storyId, first.row.id))
      .orderBy(asc(storyPage.number));
    const publicText = pages.map((page) => recast(page.text, rules)).join("\n\n");
    const text = recast(
      publicText,
      shown.flatMap((name, index) => {
        const to = newNames[index];
        return to ? [{ from: [name], to }] : [];
      }),
    );
    // Original children left without a remixer's child stay, described in text only.
    const leftover = shown.slice(childIds.length).map((name) => `${name}, a child`);
    const secondary = [...first.row.secondaryCharacters, ...leftover].slice(
      0,
      MAX_SECONDARY_CHARACTERS,
    );
    const [series] = await db
      .select({ origin: storySeries.remixOrigin })
      .from(storySeries)
      .where(eq(storySeries.id, seriesId));
    return stories.remix(
      accountId,
      { ...input, childIds },
      {
        seriesId,
        originSeriesId: series?.origin ?? seriesId,
        text,
        theme: first.row.theme,
        tone: first.row.tone,
        readingLevel: first.row.readingLevel,
        secondaryCharacters: secondary,
      },
    );
  };

  return { remix };
}
