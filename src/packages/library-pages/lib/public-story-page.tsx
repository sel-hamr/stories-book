"use client";

import { useMessages } from "../../i18n/client";
import { directionOf, format } from "../../i18n/index";
import type { Attribution, AttributionLink, PublicStoryView } from "../../library/index";
import { cx } from "../../ui/index";
import { PublicFrame } from "./public-frame";
import { RemixDrawer, type RemixFormProps } from "./remix-drawer";
import { type ReportAction, ReportDrawer } from "./report-drawer";
import { FOCUS, GHOST_SMALL } from "./styles";

export interface PublicStoryPageProps {
  story: PublicStoryView;
  signedIn: boolean;
  admin?: boolean;
  report: ReportAction;
  /** The Remix form for a signed-in Parent; absent for a visitor (they sign in first). */
  remix?: RemixFormProps;
}

/** A Public Story: every public Chapter, the children shown by Pseudonym or real name. */
export function PublicStoryPage({ story, signedIn, admin, report, remix }: PublicStoryPageProps) {
  const messages = useMessages();
  const text = messages.library;
  return (
    <PublicFrame
      signedIn={signedIn}
      admin={admin}
      title={story.title}
      lead={
        <>
          <bdi>{format(text.starring, { names: story.starring.join(", ") })}</bdi>
          {story.attribution && <Credits attribution={story.attribution} />}
        </>
      }
      aside={
        <div className="flex flex-wrap items-center gap-2">
          {remix ? (
            <RemixDrawer {...remix} />
          ) : (
            !signedIn && (
              <a href="/sign-in" className={GHOST_SMALL}>
                {text.remix.signIn}
              </a>
            )
          )}
          {!story.mine && story.visible && <ReportDrawer action={report} />}
          <a href="/library" className={GHOST_SMALL}>
            {text.read.back}
          </a>
        </div>
      }
    >
      {!story.visible && (
        <p role="status" className="rounded-2xl bg-coral/12 px-4 py-3 text-[14px]">
          {text.read.notVisible} {story.hidden?.by === "reports" && text.read.hiddenByReports}
          {story.hidden?.by === "admin" &&
            format(text.read.hiddenByAdmin, { reason: story.hidden.reason ?? "" })}
        </p>
      )}
      {story.chapterList.map((chapter) => (
        <section
          key={chapter.id}
          aria-label={chapter.title}
          lang={story.language}
          dir={directionOf(story.language)}
          className="space-y-10"
        >
          {story.chapterList.length > 1 && (
            <header>
              <p className="text-[13px] font-medium text-muted-foreground">
                {format(text.read.chapter, { number: chapter.chapter })}
              </p>
              <h2 className="font-display text-[28px] font-medium">{chapter.title}</h2>
            </header>
          )}
          <ol className="space-y-12">
            {chapter.pages.map((page) => (
              <li key={page.number} className="grid items-center gap-6 lg:grid-cols-2">
                <div className="aspect-square overflow-hidden rounded-3xl bg-muted">
                  {page.illustrated && (
                    // biome-ignore lint/performance/noImgElement: streamed by a route handler that hides it at once when moderated
                    <img
                      src={`/library/${story.seriesId}/pages/${chapter.id}/${page.number}`}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <p className="text-[13px] text-muted-foreground">
                    {format(text.read.page, { number: page.number })}
                  </p>
                  <p className="mt-3 font-display text-[clamp(20px,2vw,26px)] leading-[1.5]">
                    {page.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </PublicFrame>
  );
}

/** "Remix of …" and the first original, each a link or "original no longer available". */
export function Credits({ attribution }: { attribution: Attribution }) {
  const text = useMessages().library.read;
  const link = (credit: AttributionLink) =>
    credit ? (
      <a href={`/library/${credit.seriesId}`} className={cx("underline", FOCUS)} dir="auto">
        {credit.title}
      </a>
    ) : (
      text.unavailable
    );
  const direct = attribution.parent === undefined ? attribution.origin : attribution.parent;
  return (
    <span className="mt-1 block text-[14px]">
      {fill(text.remixOf, link(direct))}
      {attribution.parent !== undefined && (
        <> · {fill(text.firstOriginal, link(attribution.origin))}</>
      )}
    </span>
  );
}

/** A message with `{title}` replaced by an element. */
function fill(message: string, title: React.ReactNode) {
  const [before, after] = message.split("{title}");
  return (
    <>
      {before}
      {title}
      {after}
    </>
  );
}
