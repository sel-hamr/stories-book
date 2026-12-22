import type { Metadata } from "next";
import { getCatalogue } from "../../packages/catalogue/server";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import type { LibraryQuery } from "../../packages/library/index";
import { getLibrary } from "../../packages/library/server";
import { LibraryPage } from "../../packages/library-pages/index";
import { READING_LEVELS, STORY_LANGUAGES } from "../../packages/stories/index";

type Search = Promise<Record<string, string | undefined>>;

const oneOf = <T extends string>(list: readonly T[], value: string | undefined) =>
  list.find((item) => item === value);

export async function generateMetadata(): Promise<Metadata> {
  const { library } = getMessages(await getLocale());
  return {
    title: `${library.metaTitle} · Stories Book`,
    description: library.metaDescription,
    alternates: { canonical: "/library" },
  };
}

export default async function Page({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const query: LibraryQuery = {
    q: params.q?.slice(0, 100) || undefined,
    language: oneOf(STORY_LANGUAGES, params.language),
    theme: params.theme || undefined,
    tone: params.tone || undefined,
    readingLevel: oneOf(READING_LEVELS, params.readingLevel),
    sort: params.sort === "remixed" ? "remixed" : "newest",
    page: Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1),
  };
  const catalogue = getCatalogue();
  const [account, { cards, more }, themes, tones] = await Promise.all([
    currentAccount(),
    getLibrary().browse(query),
    catalogue.list("theme", { includeRetired: true }),
    catalogue.list("tone", { includeRetired: true }),
  ]);
  return (
    <LibraryPage
      signedIn={account !== null}
      admin={account?.admin}
      query={query}
      cards={cards}
      more={more}
      themes={themes.map(({ id, labels }) => ({ id, labels }))}
      tones={tones.map(({ id, labels }) => ({ id, labels }))}
    />
  );
}
