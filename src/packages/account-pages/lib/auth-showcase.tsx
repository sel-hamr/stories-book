"use client";

import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useEffect, useState } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { EASE, useReducedMotion } from "../../motion-kit/index";
import { Check, NotchCard, Picture } from "../../ui/index";

// Children reading, in the same order as `auth.showcase.slides` in the dictionaries.
const IMAGES = ["lantern", "picture-book", "together", "bedtime"];
const INTERVAL_S = 5;

/** The side panel of the Account pages: photos of children reading, changing every few seconds. */
export function AuthShowcase() {
  const { auth, common } = useMessages();
  const { slides, label, show } = auth.showcase;
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const progress = useMotionValue(0);
  const count = IMAGES.length;

  useEffect(() => {
    if (reduced || held) return;
    const controls = animate(progress, 1, {
      duration: INTERVAL_S * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        progress.set(0);
        setIndex((current) => (current + 1) % count);
      },
    });
    return () => controls.stop();
  }, [reduced, held, index, count, progress]);

  const select = (next: number) => {
    progress.set(0);
    setIndex(next);
  };
  const slide = slides[index];
  return (
    <section
      aria-label={label}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      className="relative h-full min-h-[560px] w-full"
    >
      <NotchCard
        radius={36}
        notch={{ corner: "br", width: 196, height: 70, radius: 22, inner: 36 }}
        className="absolute inset-0 bg-[#0b1d16]"
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 1.06, filter: "blur(12px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.8, delay: 0.2 } }}
            transition={{ duration: reduced ? 0 : 1.2, ease: EASE }}
            className="absolute inset-0"
          >
            <Picture
              name={IMAGES[index]}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(8_26_19/0.6),transparent_45%)]" />
        <span className="absolute start-5 top-5 flex items-center gap-2 rounded-full bg-sun px-3.5 py-2 text-[13px] font-medium text-[#14342a]">
          <Check className="size-3.5" />
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
            >
              {slide.tag}
            </motion.span>
          </AnimatePresence>
        </span>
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
