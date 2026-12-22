"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FormMessage } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { format, type Messages } from "../../i18n/index";
import type { NarrationView } from "../../rendering/index";
import { cx } from "../../ui/index";
import { PRIMARY, SECONDARY } from "./styles";

type NarrationErrors = Messages["rendering"]["narration"]["errors"];

/** Why adding narration did nothing. */
export type NarrationRefusal = { kind: keyof NarrationErrors | "queued" };

export interface NarrationProps {
  storyId: string;
  view: NarrationView;
  add: () => Promise<NarrationRefusal>;
}

const REFRESH_MS = 4000;

const audioUrl = (storyId: string, page: number) => `/stories/${storyId}/audio/${page}`;

/**
 * Narration in the reader: the offer (Pro, with its Credit cost), the progress while it records,
 * and once ready a "play the Story" button that reads every page in turn, scrolling to each.
 */
export function NarrationPanel({ storyId, view, add }: NarrationProps) {
  const text = useMessages().rendering.narration;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [refusal, setRefusal] = useState<keyof NarrationErrors | null>(null);
  const recording = view.status === "queued" || view.status === "generating";
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [recording, router]);

  const start = () => {
    if (!window.confirm(format(text.confirm, { cost: view.credits }))) return;
    startTransition(async () => {
      const result = await add();
      setRefusal(result.kind === "queued" ? null : result.kind);
    });
  };

  return (
    <section
      aria-labelledby="narration-title"
      className="flex flex-col gap-3 rounded-3xl bg-muted p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="space-y-1">
        <h2 id="narration-title" className="text-[15px] font-semibold">
          {text.title}
        </h2>
        <p role="status" className="text-[14px] text-muted-foreground">
          {view.status === null && (view.allowed ? text.addHint : text.proOnly)}
          {view.status === "queued" && text.status.queued}
          {view.status === "generating" &&
            format(text.status.generating, { done: view.pagesDone, total: view.pageCount })}
          {view.status === "ready" && text.status.ready}
          {view.status === "failed" && format(text.status.failed, { credits: view.credits })}
        </p>
        {view.allowed && view.canAdd === false && view.status !== "ready" && !recording && (
          <p className="text-[13px] text-coral">{format(text.notEnough, { cost: view.credits })}</p>
        )}
      </div>
      <div className="flex shrink-0 gap-2">
        {view.status === "ready" && <PlayAll storyId={storyId} pageCount={view.pageCount} />}
        {!view.allowed && (
          <a href="/account" className={SECONDARY}>
            {text.goPro}
          </a>
        )}
        {view.allowed && (view.status === null || view.status === "failed") && (
          <button
            type="button"
            onClick={start}
            disabled={!view.canAdd || pending}
            aria-busy={pending}
            className={cx(PRIMARY, "h-10 px-5 text-sm")}
          >
            {format(view.status === "failed" ? text.retry : text.add, { cost: view.credits })}
          </button>
        )}
      </div>
      {refusal && <FormMessage tone="error">{text.errors[refusal]}</FormMessage>}
    </section>
  );
}

/** Reads every page in turn, from the first, scrolling each page into view as it starts. */
function PlayAll({ storyId, pageCount }: { storyId: string; pageCount: number }) {
  const text = useMessages().rendering.narration;
  const audio = useRef<HTMLAudioElement | null>(null);
  const [page, setPage] = useState<number | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const play = (number: number) => {
    if (number > pageCount) {
      setPage(null);
      return;
    }
    audio.current ??= new Audio();
    const player = audio.current;
    player.src = audioUrl(storyId, number);
    player.onended = () => play(number + 1);
    setPage(number);
    document
      .getElementById(`page-${number}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    void player.play().catch(() => setPage(null));
  };

  const stop = () => {
    audio.current?.pause();
    setPage(null);
  };

  return (
    <button
      type="button"
      onClick={page === null ? () => play(1) : stop}
      aria-pressed={page !== null}
      className={cx(PRIMARY, "h-10 px-5 text-sm")}
    >
      {page === null ? text.playAll : text.pause}
    </button>
  );
}

/** One page's narration, under its text, once recorded. */
export function PageAudio({ storyId, page }: { storyId: string; page: number }) {
  const text = useMessages().rendering.narration;
  return (
    // biome-ignore lint/a11y/useMediaCaption: the page's text is printed right above it
    <audio
      controls
      preload="none"
      src={audioUrl(storyId, page)}
      aria-label={format(text.listen, { number: page })}
      className="mt-4 h-10 w-full max-w-sm"
    />
  );
}
