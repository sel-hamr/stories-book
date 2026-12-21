import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { PHOTO_PROVIDER } from "../../../packages/stories/index";
import { getStories } from "../../../packages/stories/server";
import { StoryReaderPage } from "../../../packages/story-pages/index";
import { continueStory, deleteStory } from "../actions";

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
  const service = getStories();
  const story = await service.get(account.id, (await params).id);
  if (!story) notFound();
  const choices = story.continuable ? await service.choices(account.id) : null;
  return (
    <StoryReaderPage
      story={story}
      remove={deleteStory.bind(null, story.id)}
      continuing={
        choices
          ? {
              action: continueStory.bind(null, story.id),
              starring: story.starring,
              joinable: choices.starrable.filter(
                (child) => !story.starringProfileIds.includes(child.id),
              ),
              costs: choices.lengths,
              balance: choices.balance.total,
              inheritedSecondary: story.secondaryCharacters.length,
              provider: PHOTO_PROVIDER,
            }
          : undefined
      }
    />
  );
}
