import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBilling } from "../../../packages/billing/server";
import { getMessages, LANGUAGE_NAMES } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { getLibrary } from "../../../packages/library/server";
import { PublicStoryPage } from "../../../packages/library-pages/index";
import { PHOTO_PROVIDER } from "../../../packages/stories/index";
import { getStories } from "../../../packages/stories/server";
import { remixStory, reportStory } from "../actions";

type Params = { params: Promise<{ id: string }> };

// Search engines index the text, never the illustrations (ADR 0005). The share card is generated
// by opengraph-image.tsx: no Avatar, the children by the names the Parent chose.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const story = await getLibrary().read(id);
  if (!story) return { title: "Stories Book", robots: { index: false } };
  const { library } = getMessages(await getLocale());
  const description = `${story.chapterList[0]?.pages[0]?.text ?? ""} · ${LANGUAGE_NAMES[story.language]}`;
  return {
    title: `${story.title} · ${library.metaTitle}`,
    description: description.slice(0, 200),
    alternates: { canonical: `/library/${id}` },
    robots: { index: true, follow: true, noimageindex: true, googleBot: { noimageindex: true } },
    openGraph: { type: "article", title: story.title, description: description.slice(0, 200) },
    twitter: { card: "summary_large_image", title: story.title },
  };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  const account = await currentAccount();
  const viewer = { accountId: account?.id, admin: account?.admin };
  const story = await getLibrary().read(id, viewer);
  if (!story) notFound();
  const remixing = account && story.visible ? await remixForm(account.id, story) : undefined;
  return (
    <PublicStoryPage
      story={story}
      signedIn={account !== null}
      admin={account?.admin}
      report={reportStory.bind(null, id)}
      remix={remixing}
    />
  );
}

async function remixForm(
  accountId: string,
  story: NonNullable<Awaited<ReturnType<ReturnType<typeof getLibrary>["read"]>>>,
) {
  const choices = await getStories().choices(accountId);
  const { storyLengths } = await getBilling().entitlements(accountId);
  // A Remix keeps the first Chapter's length when the Plan allows it, else the longest allowed.
  const length = storyLengths.includes(story.length)
    ? story.length
    : (storyLengths.at(-1) ?? "short");
  const cost = choices.lengths.find((entry) => entry.length === length)?.cost ?? 0;
  return {
    action: remixStory.bind(null, story.seriesId),
    places: story.remixPlaces,
    starrable: choices.starrable,
    styles: choices.styles,
    style: story.illustrationStyle,
    language: story.language,
    length,
    cost,
    balance: choices.balance.total,
    provider: PHOTO_PROVIDER,
  };
}
