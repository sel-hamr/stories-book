// Publishing a Series: the Parent's choices per child, the consent with the children's names, the
// Pseudonyms in the title the library searches, and unpublishing.
import { and, asc, eq } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import { createConsents } from "../../consents/index";
import type { Database } from "../../db/index";
import { type PublicName, publicSeries, storyPage, storySeries } from "../../db/schema";
import { castOf, display, hiddenOf, readyChapters } from "./chapters";
import { cleanName, MAX_SPELLINGS, recast, sameName, suggestPseudonyms } from "./names";
import type { Library, NameChoice, PublicStatus } from "./types";

/** The Parent's choices as stored, or null when one is not valid. */
function cleanChoices(cast: readonly string[], choices: unknown): PublicName[] | null {
  if (!Array.isArray(choices) || choices.length !== cast.length) return null;
  const names: PublicName[] = [];
  for (const [index, name] of cast.entries()) {
    const choice = choices[index] as NameChoice | undefined;
    if (choice?.shownAs !== "pseudonym" && choice?.shownAs !== "real") return null;
    const pseudonym = cleanName(choice.pseudonym);
    // A Pseudonym can't be a name of the cast: it would read as that child.
    if (!pseudonym || cast.some((other) => sameName(other, pseudonym))) return null;
    const spellings = (choice.spellings ?? []).map((spelling) => cleanName(spelling));
    if (spellings.length > MAX_SPELLINGS || spellings.some((s) => s === null)) return null;
    names.push({ name, shownAs: choice.shownAs, pseudonym, spellings: spellings as string[] });
  }
  const pseudonyms = names.map((name) => name.pseudonym);
  if (pseudonyms.some((p, at) => pseudonyms.findIndex((o) => sameName(o, p)) !== at)) return null;
  return names;
}

const statusOf = (row: typeof publicSeries.$inferSelect): PublicStatus => ({
  published: row.published,
  hidden: hiddenOf(row),
  names: row.names,
});

export function createPublishing({ db, clock }: { db: Database; clock: Clock }) {
  async function owned(accountId: string, seriesId: string) {
    const [row] = await db
      .select({ id: storySeries.id })
      .from(storySeries)
      .where(and(eq(storySeries.id, seriesId), eq(storySeries.accountId, accountId)));
    return row !== undefined;
  }

  async function current(seriesId: string) {
    const [row] = await db.select().from(publicSeries).where(eq(publicSeries.seriesId, seriesId));
    return row ?? null;
  }

  const status: Library["status"] = async (accountId, seriesId) => {
    const row = await current(seriesId);
    return row && row.accountId === accountId ? statusOf(row) : null;
  };

  const publishForm: Library["publishForm"] = async (accountId, seriesId) => {
    if (!(await owned(accountId, seriesId))) return null;
    const chapters = (await readyChapters(db, [seriesId])).get(seriesId) ?? [];
    const first = chapters[0];
    if (!first) return null;
    const cast = castOf(chapters);
    const suggested = suggestPseudonyms(cast, first.row.language);
    const [page] = await db
      .select({ text: storyPage.text })
      .from(storyPage)
      .where(eq(storyPage.storyId, first.row.id))
      .orderBy(asc(storyPage.number))
      .limit(1);
    return {
      seriesId,
      language: first.row.language,
      cast: cast.map((name, index) => ({ name, suggested: suggested[index] ?? "" })),
      status: await status(accountId, seriesId),
      sample: page?.text ?? "",
    };
  };

  const publish: Library["publish"] = async (accountId, seriesId, input) => {
    if (!(await owned(accountId, seriesId))) return { kind: "not-found" };
    const chapters = (await readyChapters(db, [seriesId])).get(seriesId) ?? [];
    const first = chapters[0];
    if (!first) return { kind: "not-ready" };
    if (input.consent !== true) return { kind: "consent-required" };
    const cast = castOf(chapters);
    const names = cleanChoices(cast, input.names);
    if (!names) return { kind: "invalid-names" };
    const now = clock.now();
    const title = recast(first.row.title ?? "", display(names).rules);
    const shown = {
      names,
      title,
      language: first.row.language,
      theme: first.row.theme,
      tone: first.row.tone,
      readingLevel: first.row.readingLevel,
    };
    await db.transaction(async (tx) => {
      await createConsents({ db: tx, clock }).record(accountId, [
        {
          type: "publishing",
          details: {
            seriesId,
            statement: "I am the guardian of these children and agree to them being public",
            children: names.map(({ name, shownAs, pseudonym }) => ({ name, shownAs, pseudonym })),
          },
        },
      ]);
      // Publishing again keeps the first date and any hide; it goes back to the review queue.
      await tx
        .insert(publicSeries)
        .values({
          seriesId,
          accountId,
          published: true,
          publishedAt: now,
          updatedAt: now,
          ...shown,
        })
        .onConflictDoUpdate({
          target: publicSeries.seriesId,
          set: { published: true, reviewedAt: null, updatedAt: now, ...shown },
        });
    });
    return { kind: "published" };
  };

  const unpublish: Library["unpublish"] = async (accountId, seriesId) => {
    const done = await db
      .update(publicSeries)
      .set({ published: false })
      .where(and(eq(publicSeries.seriesId, seriesId), eq(publicSeries.accountId, accountId)))
      .returning({ id: publicSeries.seriesId });
    return done.length > 0 ? "done" : "not-found";
  };

  return { publishForm, publish, unpublish, status };
}
