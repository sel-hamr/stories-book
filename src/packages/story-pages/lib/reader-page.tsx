"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { AccountFrame } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { directionOf, format } from "../../i18n/index";
import type { StoryView } from "../../stories/index";
import { ContinueDrawer, type ContinueFormProps } from "./continue-drawer";
import { NarrationPanel, type NarrationProps, PageNarration } from "./narration-panel";
import { SECONDARY } from "./styles";

/** Why a delete did nothing. */
type RemoveRefusal = { kind: "not-found" | "in-progress" };

export interface StoryReaderPageProps {
  story: StoryView;
  /** The next Chapter's form, when this Story can be continued. */
  continuing?: ContinueFormProps;
  remove: () => Promise<RemoveRefusal>;
  /** More actions in the title row, e.g. Publish. */
  actions?: ReactNode;
  /** Under the title, e.g. a Remix's credits. */
  credits?: ReactNode;
  /** Narration's state and how to add it. */
  narration?: Omit<NarrationProps, "storyId">;
  /** The Plan prints a watermark on the PDF (Free). */
  watermarkedPdf?: boolean;
}

const REFRESH_MS = 5000;

/**
 * Reads a Story page by page. While it is being made, the page refreshes itself so new pages and
 * illustrations appear as they finish. The text is laid out here, never drawn in the images.
 */
export function StoryReaderPage({
  story,
  continuing,
  remove,
  actions,
  credits,
  narration,
  watermarkedPdf = false,
}: StoryReaderPageProps) {
  const messages = useMessages();
  const text = messages.stories;
  const [refusal, setRefusal] = useState<RemoveRefusal["kind"] | null>(null);
  const confirmRemove = async () => {
    if (!window.confirm(messages.storyOptions.remove.confirm)) return;
    setRefusal((await remove()).kind);
  };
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
          {credits}
        </>
      }
      aside={
        <div className="flex flex-wrap gap-2">
          {continuing && <ContinueDrawer {...continuing} />}
          {story.status === "ready" && (
            <a
              href={`/stories/${story.id}/pdf`}
              download
              title={watermarkedPdf ? messages.rendering.pdf.watermarked : undefined}
              className={SECONDARY}
            >
              {messages.rendering.pdf.download}
            </a>
          )}
          {story.status === "ready" && (
            <a
              href={`/stories/${story.id}/print`}
              title={messages.printing.orderHint}
              className={SECONDARY}
            >
              {messages.printing.order}
            </a>
          )}
          {actions}
          <a href="/stories" className={SECONDARY}>
            {text.reader.back}
          </a>
        </div>
      }
    >
      {refusal && (
        <p role="alert" className="rounded-2xl bg-coral/12 px-4 py-3 text-[14px]">
          {messages.storyOptions.errors[refusal]}
        </p>
      )}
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
      {story.status === "ready" && narration && (
        <NarrationPanel storyId={story.id} {...narration} />
      )}
      <ol className="space-y-12" lang={story.language} dir={directionOf(story.language)}>
        {story.pages.map((page) => (
          <li
            key={page.number}
            id={`page-${page.number}`}
            className="grid scroll-mt-24 items-center gap-6 lg:grid-cols-2"
          >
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
              {narration && page.number <= narration.view.pagesDone && (
                <PageNarration storyId={story.id} page={page.number} />
              )}
            </div>
          </li>
        ))}
      </ol>
      {!inProgress && (
        <button type="button" onClick={confirmRemove} className={SECONDARY}>
          {messages.storyOptions.remove.action}
        </button>
      )}
    </AccountFrame>
  );
}
