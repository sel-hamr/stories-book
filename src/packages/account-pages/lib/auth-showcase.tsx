"use client";

import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { EASE, useReducedMotion } from "../../motion-kit/index";
import { NotchCard } from "../../ui/index";
import { LiquidPhotos } from "./liquid-photos";

// Children reading, in the same order as `auth.showcase.slides` in the dictionaries.
const IMAGES = ["lantern", "picture-book", "together", "bedtime"];
const INTERVAL_S = 5;
// How far a drag across the photo must go, in CSS px, to change it.
const SWIPE_PX = 40;

const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

/** The side panel of the Account pages: photos of children reading, changing every few seconds. */
export function AuthShowcase() {
  const { auth, common } = useMessages();
  const { slides, label, show } = auth.showcase;
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [held, setHeld] = useState(false);
  const progress = useMotionValue(0);
  const dragFrom = useRef<number | null>(null);
  const count = IMAGES.length;

  useEffect(() => {
    if (reduced || held) return;
    const controls = animate(progress, 1, {
      duration: INTERVAL_S * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        progress.set(0);
        setDirection(1);
        setIndex((current) => (current + 1) % count);
      },
    });
    return () => controls.stop();
  }, [reduced, held, index, count, progress]);

  const select = (next: number, towards: 1 | -1 = next > index ? 1 : -1) => {
    if (next === index) return;
    progress.set(0);
    setDirection(towards);
    setIndex(next);
  };
  const step = (by: 1 | -1) => select((index + by + count) % count, by);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as Element).closest("button")) return;
    dragFrom.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (dragFrom.current === null) return;
    const moved = event.clientX - dragFrom.current;
    dragFrom.current = null;
    if (Math.abs(moved) < SWIPE_PX) return;
    // Dragging the photo away towards where the reading starts brings the next one.
    const towardsStart = isRtl(event.currentTarget) ? moved > 0 : moved < 0;
    step(towardsStart ? 1 : -1);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const forward = (event.key === "ArrowRight") !== isRtl(event.currentTarget);
    step(forward ? 1 : -1);
  };

  const slide = slides[index];
  return (
    <section
      aria-label={label}
      aria-roledescription="carousel"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragFrom.current = null;
      }}
      onKeyDown={onKeyDown}
      className="relative h-full min-h-[560px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
    >
      <NotchCard
        radius={36}
        notch={{ corner: "br", width: 196, height: 70, radius: 22, inner: 36 }}
        className="absolute inset-0 bg-[#0b1d16]"
      >
        <LiquidPhotos
          names={IMAGES}
          index={index}
          direction={direction}
          reduced={reduced}
          sizes="(min-width: 1024px) 50vw, 100vw"
        />
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(8_26_19/0.6),transparent_45%)]" />
        <div className="absolute start-5 bottom-5 max-w-[calc(100%-250px)] rounded-[18px] bg-black/40 px-4 py-3 text-[15px] leading-snug text-white backdrop-blur-xl max-sm:end-5 max-sm:bottom-[86px] max-sm:max-w-none">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.p
              key={index}
              initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
              transition={{ duration: reduced ? 0 : 0.7, ease: EASE }}
            >
              {slide.caption}
            </motion.p>
          </AnimatePresence>
        </div>
      </NotchCard>
      <div className="absolute end-0 bottom-0 flex h-[60px] w-[184px] items-center gap-3 rounded-full bg-muted px-5">
        <span className="shrink-0 text-[13px] font-medium text-muted-foreground tabular-nums">
          {format(common.countOf, { index: index + 1, count })}
        </span>
        <div className="flex flex-1 gap-1">
          {IMAGES.map((name, at) => (
            <button
              key={name}
              type="button"
              aria-label={format(show, { index: at + 1 })}
              aria-current={at === index || undefined}
              onClick={() => select(at)}
              className="grid h-6 flex-1 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <span className="relative block h-1 w-full overflow-hidden rounded-full bg-foreground/15">
                <motion.span
                  style={{ scaleX: at === index ? (reduced ? 1 : progress) : at < index ? 1 : 0 }}
                  className="absolute inset-0 origin-left rounded-full bg-foreground rtl:origin-right"
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
