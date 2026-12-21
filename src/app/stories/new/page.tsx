import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMessages } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { PHOTO_PROVIDER } from "../../../packages/stories/index";
import { getStories } from "../../../packages/stories/server";
import { NewStoryPage } from "../../../packages/story-pages/index";
import { createStory } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  const { stories } = getMessages(await getLocale());
  return { title: `${stories.create.metaTitle} · Stories Book` };
}

export default async function Page() {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const [choices, locale] = await Promise.all([getStories().choices(account.id), getLocale()]);
  return (
    <NewStoryPage
      action={createStory}
      starrable={choices.starrable}
      costs={choices.lengths}
      balance={choices.balance.total}
      language={locale}
      provider={PHOTO_PROVIDER}
    />
  );
}
