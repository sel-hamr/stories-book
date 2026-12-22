import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { getLibrary } from "../../../packages/library/server";
import { Credits, PublishDrawer } from "../../../packages/library-pages/index";
import { PHOTO_PROVIDER } from "../../../packages/stories/index";
import { getStories } from "../../../packages/stories/server";
import { StoryReaderPage } from "../../../packages/story-pages/index";
import { publishSeries, unpublishSeries } from "../../library/actions";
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
  const library = getLibrary();
  const [publishForm, attribution] = await Promise.all([
    library.publishForm(account.id, story.seriesId),
    library.attribution(story.seriesId),
  ]);
  return (
    <StoryReaderPage
      story={story}
      remove={deleteStory.bind(null, story.id)}
      credits={attribution && <Credits attribution={attribution} />}
      actions={
        publishForm && (
          <PublishDrawer
            form={publishForm}
            publish={publishSeries.bind(null, story.seriesId, publishForm.cast.length)}
            unpublish={unpublishSeries.bind(null, story.seriesId)}
          />
        )
      }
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
