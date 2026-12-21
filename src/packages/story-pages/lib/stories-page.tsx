"use client";

import { AccountFrame } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import type { Notification } from "../../notifications/index";
import type { StorySummary } from "../../stories/index";
import { cx } from "../../ui/index";
import { NewStoryDrawer } from "./new-story-drawer";
import type { NewStoryFormProps } from "./new-story-form";
import { FOCUS, SECONDARY } from "./styles";

interface StoriesPageProps {
  stories: StorySummary[];
  notifications: Notification[];
  markAllRead: () => Promise<void>;
  /** What the New Story drawer needs. */
  create: NewStoryFormProps;
  /** Open the New Story drawer on arrival. */
  creating?: boolean;
}

/** The Parent's library: unread notifications, then every Story, newest first. */
export function StoriesPage({
  stories,
  notifications,
  markAllRead,
  create,
  creating,
}: StoriesPageProps) {
  const text = useMessages().stories;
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
      {stories.length === 0 ? (
        <p className="text-muted-foreground">{text.empty}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
            <li key={story.id}>
              <a
                href={`/stories/${story.id}`}
                className={cx(
                  "block h-full rounded-3xl border border-foreground/12 p-5 transition-colors duration-300 hover:bg-muted",
                  FOCUS,
                )}
              >
                <p className="text-[17px] font-medium" dir="auto">
                  {story.title ?? text.untitled}
                </p>
                <p className="mt-1 text-[14px] text-muted-foreground">
                  <bdi>{story.starring.join(", ")}</bdi> ·{" "}
                  {format(text.pages, { count: story.pageCount })}
                </p>
                <p className="mt-3 text-[13px] font-medium">{text.status[story.status]}</p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </AccountFrame>
  );
}
