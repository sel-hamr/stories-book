"use client";

import { AccountFrame } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import type { Notification } from "../../notifications/index";
import type { SeriesSummary, StorySummary } from "../../stories/index";
import { cx } from "../../ui/index";
import { NewStoryDrawer } from "./new-story-drawer";
import type { NewStoryFormProps } from "./new-story-form";
import { FOCUS, SECONDARY } from "./styles";

interface StoriesPageProps {
  /** The library, grouped by Series. */
  series: SeriesSummary[];
  notifications: Notification[];
  markAllRead: () => Promise<void>;
  /** What the New Story drawer needs. */
  create: NewStoryFormProps;
  /** Open the New Story drawer on arrival. */
  creating?: boolean;
}

/** The Parent's library: unread notifications, then every Story, newest first. */
export function StoriesPage({
  series,
  notifications,
  markAllRead,
  create,
  creating,
}: StoriesPageProps) {
  const messages = useMessages();
  const text = messages.stories;
  const stories = series.flatMap((one) => one.chapters);
  const titleOf = (id: string | null) =>
    stories.find((story) => story.id === id)?.title ?? text.untitled;
  return (
    <AccountFrame
      title={text.title}
      lead={text.lead}
      aside={<NewStoryDrawer form={create} defaultOpen={creating} />}
    >
      {notifications.length > 0 && (
        <section aria-label={text.title} className="space-y-3">
          <ul className="space-y-2">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                role="status"
                className="rounded-2xl bg-leaf/15 px-4 py-3 text-[14px]"
              >
                {notification.storyId ? (
                  <a href={`/stories/${notification.storyId}`} className={cx("underline", FOCUS)}>
                    {format(text.notifications[notification.kind], {
                      title: titleOf(notification.storyId),
                    })}
                  </a>
                ) : (
                  format(text.notifications[notification.kind], { title: "" })
                )}
              </li>
            ))}
          </ul>
          <form action={markAllRead}>
            <button type="submit" className={SECONDARY}>
              {text.notifications.dismiss}
            </button>
          </form>
        </section>
      )}
      {series.length === 0 ? (
        <p className="text-muted-foreground">{text.empty}</p>
      ) : (
        <div className="space-y-10">
          {series.map((one) =>
            one.chapters.length === 1 ? (
              <ul key={one.id} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StoryCard story={one.chapters[0] as StorySummary} />
              </ul>
            ) : (
              <section
                key={one.id}
                aria-label={format(messages.storyOptions.series, { count: one.chapters.length })}
              >
                <p className="mb-3 text-[13px] font-medium text-muted-foreground">
                  {format(messages.storyOptions.series, { count: one.chapters.length })}
                </p>
                <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {one.chapters.map((story) => (
                    <StoryCard key={story.id} story={story} chapter />
                  ))}
                </ol>
              </section>
            ),
          )}
        </div>
      )}
    </AccountFrame>
  );
}

/** One Story in the library; in a Series, labelled with its Chapter. */
function StoryCard({ story, chapter = false }: { story: StorySummary; chapter?: boolean }) {
  const messages = useMessages();
  const text = messages.stories;
  return (
    <li>
      <a
        href={`/stories/${story.id}`}
        className={cx(
          "block h-full rounded-3xl border border-foreground/12 p-5 transition-colors duration-300 hover:bg-muted",
          FOCUS,
        )}
      >
        {chapter && (
          <p className="mb-1 text-[12px] font-medium tracking-wide text-muted-foreground uppercase">
            {format(messages.storyOptions.chapter, { number: story.chapter })}
          </p>
        )}
        <p className="text-[17px] font-medium" dir="auto">
          {story.title ?? text.untitled}
        </p>
        <p className="mt-1 text-[14px] text-muted-foreground">
          <bdi>{story.starring.join(", ")}</bdi> · {format(text.pages, { count: story.pageCount })}
        </p>
        <p className="mt-3 text-[13px] font-medium">{text.status[story.status]}</p>
      </a>
    </li>
  );
}
