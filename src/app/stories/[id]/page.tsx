import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { getStories } from "../../../packages/stories/server";
import { StoryReaderPage } from "../../../packages/story-pages/index";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const account = await currentAccount();
  const story = account ? await getStories().get(account.id, (await params).id) : null;
  const { stories } = getMessages(await getLocale());
  return { title: `${story?.title ?? stories.untitled} · Stories Book` };
}

export default async function Page({ params }: Params) {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const story = await getStories().get(account.id, (await params).id);
  if (!story) notFound();
  return <StoryReaderPage story={story} />;
}
