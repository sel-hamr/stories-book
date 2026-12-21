"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AccountFrame } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { directionOf, format } from "../../i18n/index";
import type { StoryView } from "../../stories/index";
import { SECONDARY } from "./styles";

const REFRESH_MS = 5000;

/**
 * Reads a Story page by page. While it is being made, the page refreshes itself so new pages and
 * illustrations appear as they finish. The text is laid out here, never drawn in the images.
 */
export function StoryReaderPage({ story }: { story: StoryView }) {
  const text = useMessages().stories;
  const router = useRouter();
  const inProgress = story.status === "queued" || story.status === "generating";
  useEffect(() => {
    if (!inProgress) return;
    const timer = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [inProgress, router]);
  const illustrated = story.pages.filter((page) => page.illustrated).length;
  return (
    <AccountFrame
      title={story.title ?? text.untitled}
      lead={
        <>
          <bdi>{story.starring.join(", ")}</bdi> · {text.status[story.status]}
        </>
      }
      aside={
        <a href="/stories" className={SECONDARY}>
          {text.reader.back}
        </a>
      }
    >
      {inProgress && (
        <p role="status" className="rounded-2xl bg-leaf/15 px-4 py-3 text-[14px]">
          {format(text.reader.progress, { done: illustrated, total: story.pageCount })}
        </p>
      )}
      {story.status === "failed" && (
        <p role="alert" className="rounded-2xl bg-coral/12 px-4 py-3 text-[14px]">
          {format(text.reader.failed, { credits: story.credits })}
        </p>
      )}
      <ol className="space-y-12" lang={story.language} dir={directionOf(story.language)}>
        {story.pages.map((page) => (
          <li key={page.number} className="grid items-center gap-6 lg:grid-cols-2">
            <div className="aspect-square overflow-hidden rounded-3xl bg-muted">
              {page.illustrated ? (
                // biome-ignore lint/performance/noImgElement: private images streamed by a route handler
                <img
                  src={`/stories/${story.id}/pages/${page.number}`}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <p className="grid size-full place-items-center text-[14px] text-muted-foreground">
                  {text.reader.illustrating}
                </p>
              )}
            </div>
            <div>
              <p className="text-[13px] text-muted-foreground">
                {format(text.reader.page, { number: page.number })}
              </p>
              <p className="mt-3 font-display text-[clamp(20px,2vw,26px)] leading-[1.5]">
                {page.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </AccountFrame>
  );
}
