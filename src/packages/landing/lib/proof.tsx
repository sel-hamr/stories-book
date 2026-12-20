import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE, Reveal, RevealText, useReducedMotion } from "../../motion-kit/index";
import { Chevron, CONTAINER, cx, NotchCard, TITLE } from "../../ui/index";

const QUOTE_SECONDS = 7;

const QUOTES = [
  {
    quote:
      "We used to brief three agencies for a campaign. Now two of us explore forty directions on Monday and present on Tuesday.",
    name: "Mara Lindqvist",
    role: "Creative lead, Northfield",
  },
  {
    quote:
      "Staying loose early and locking in detail later is the closest any tool has come to how we already sketch.",
    name: "Tomás Reyes",
    role: "Art director, Lumen Supply",
  },
  {
    quote:
      "The brand kit keeps every output on palette, so review is about ideas instead of corrections.",
    name: "Hana Okafor",
    role: "Design manager, Field and Form",
  },
];

interface CountUpProps {
  to: number;
  decimals?: number;
  suffix?: string;
}

function CountUp({ to, decimals = 0, suffix = "" }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const value = useMotionValue(0);
  const label = useTransform(value, (current) => `${current.toFixed(decimals)}${suffix}`);
  useEffect(() => {
    if (reduced) return void value.set(to);
    if (!inView) return;
    const controls = animate(value, to, { duration: 1.8, ease: EASE });
    return () => controls.stop();
  }, [inView, reduced, to, value]);
  return <motion.span ref={ref}>{label}</motion.span>;
}

export function Proof() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const progress = useMotionValue(0);
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.15 });
  useEffect(() => {
    progress.set(0);
  }, [index, progress]);
  useEffect(() => {
    if (reduced || paused || !inView) return;
    const controls = animate(progress, 1, {
      duration: (1 - progress.get()) * QUOTE_SECONDS,
      ease: "linear",
      onComplete: () => setIndex((current) => (current + 1) % QUOTES.length),
    });
    return () => controls.stop();
  }, [index, paused, progress, reduced, inView]);
  const go = (delta: number) =>
    setIndex((current) => (current + delta + QUOTES.length) % QUOTES.length);
  const active = QUOTES[index];
  const initials = active.name
    .split(" ")
    .map((part) => part[0])
    .join("");
  return (
    <section
      ref={sectionRef}
      id="proof"
      aria-labelledby="proof-title"
      className="relative py-24 sm:py-32"
    >
      <div className={CONTAINER}>
        <RevealText
          as="h2"
          id="proof-title"
          className={cx(TITLE, "max-w-[16ch]")}
          segments={["Teams that start soft", { text: "ship sharper work", muted: true }]}
        />
        <div className="mt-14 grid gap-3 lg:mt-20 lg:grid-cols-12">
          <Reveal className="relative lg:col-span-8">
            <div
              onPointerEnter={() => setPaused(true)}
              onPointerLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={() => setPaused(false)}
              className="relative"
            >
              <NotchCard
                radius={40}
                notch={{ corner: "tr", width: 196, height: 64, radius: 20, inner: 36 }}
                className="relative flex min-h-[420px] flex-col justify-between bg-muted p-7 pt-24 sm:p-10 sm:pt-10 lg:min-h-[480px] lg:p-12"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.figure
                    key={active.name}
                    initial={!reduced && { opacity: 0, filter: "blur(14px)", y: 12 }}
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    exit={reduced ? { opacity: 1 } : { opacity: 0, filter: "blur(14px)", y: -12 }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className="flex h-full flex-1 flex-col justify-between gap-12"
                  >
                    <blockquote className="max-w-[24ch] pr-0 text-[clamp(26px,3vw,44px)] leading-[1.12] font-medium tracking-[-0.035em] text-balance sm:pr-24">
                      {active.quote}
                    </blockquote>
                    <figcaption className="flex items-center gap-4">
                      <span className="grid size-12 place-items-center rounded-full bg-foreground text-[14px] font-medium text-background">
                        {initials}
                      </span>
                      <span>
                        <span className="block text-[16px] font-medium">{active.name}</span>
                        <span className="block text-[14px] text-muted-foreground">
                          {active.role}
                        </span>
                      </span>
                    </figcaption>
                  </motion.figure>
                </AnimatePresence>
              </NotchCard>
              <div className="absolute top-0 right-0 flex h-14 w-[188px] items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous quote"
                  className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-[scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95"
                >
                  <Chevron flip />
                </button>
                <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
                  <motion.span
                    style={{ scaleX: reduced ? 1 : progress }}
                    className="absolute inset-0 origin-left rounded-full bg-foreground"
                  />
                </span>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next quote"
                  className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-[scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95"
                >
                  <Chevron />
                </button>
              </div>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1 lg:grid-rows-[1.2fr_1fr]">
            <Reveal delay={0.08} className="col-span-2 lg:col-span-1">
              <div className="group relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-[40px] bg-foreground p-7 text-background sm:p-8">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-1/3 -right-1/4 aspect-square w-[90%] rounded-full border border-background/15 transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-1/4 -right-[12%] aspect-square w-[60%] rounded-full border border-background/15 transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                />
                <p className="relative text-[clamp(56px,6vw,88px)] leading-none font-medium tracking-[-0.055em]">
                  <CountUp to={3.2} decimals={1} suffix="M" />
                </p>
                <p className="relative max-w-[16rem] text-[15px] leading-snug text-background/70">
                  Frames resolved by Softfocus every week
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.14}>
              <div className="flex aspect-square flex-col items-center justify-center rounded-full bg-muted p-6 text-center lg:aspect-auto lg:h-full lg:rounded-[40px]">
                <p className="text-[clamp(40px,4vw,60px)] leading-none font-medium tracking-[-0.05em]">
                  <CountUp to={40} suffix="k" />
                </p>
                <p className="mt-2 text-[13.5px] leading-snug text-muted-foreground">
                  Designers directing it
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.2} className="lg:hidden">
              <div className="flex aspect-square flex-col items-center justify-center rounded-full bg-muted p-6 text-center">
                <p className="text-[clamp(40px,4vw,60px)] leading-none font-medium tracking-[-0.05em]">
                  <CountUp to={62} suffix="%" />
                </p>
                <p className="mt-2 text-[13.5px] leading-snug text-muted-foreground">
                  Fewer revision rounds
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
