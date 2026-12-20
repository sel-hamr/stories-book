import { motion, useInView } from "motion/react";
import { type ReactNode, useRef } from "react";
import { FlowField } from "../../flow-field/index";
import { useLocale, useMessages } from "../../i18n/client";
import { EASE, useIntroStarted, useReducedMotion } from "../../motion-kit/index";
import { cx, Picture, PillLink } from "../../ui/index";

const SOURCES = {
  light: "/media/hero-light.jpg",
  dark: "/media/hero-dark.jpg",
  mask: "/media/hero-mask.png",
};
function HeroImage({ sizes, className }: { sizes: string; className?: string }) {
  return (
    <>
      <Picture name="hero-light" sizes={sizes} className={cx("dark:hidden", className)} />
      <Picture name="hero-dark" sizes={sizes} className={cx("hidden dark:block", className)} />
    </>
  );
}

/** The oversized name behind the subject; letters surface one by one. */
function Wordmark({ text }: { text: string }) {
  const started = useIntroStarted();
  const reduced = useReducedMotion();
  const hidden = { opacity: 0, y: "55%", filter: "blur(24px)" };
  return (
    <>
      {Array.from(text).map((letter, index) => (
        <motion.span
          key={`${letter}-${index}`}
          initial={!reduced && hidden}
          animate={started || reduced ? { opacity: 1, y: "0%", filter: "blur(0px)" } : hidden}
          transition={{ duration: 1.7, delay: reduced ? 0 : 0.55 + 0.07 * index, ease: EASE }}
          className="inline-block"
        >
          {letter === " " ? "\u00a0" : letter}
        </motion.span>
      ))}
    </>
  );
}

interface EntranceProps {
  children: ReactNode;
  delay: number;
  x?: number;
  y?: number;
  className?: string;
}

/** Page-load entrance: waits for the intro signal, then slides and sharpens. */
function Entrance({ children, delay, x = 0, y = 14, className }: EntranceProps) {
  const started = useIntroStarted();
  const reduced = useReducedMotion();
  const hidden = { opacity: 0, x, y, filter: "blur(12px)" };
  return (
    <motion.div
      initial={!reduced && hidden}
      animate={started || reduced ? { opacity: 1, x: 0, y: 0, filter: "blur(0px)" } : hidden}
      transition={{ duration: 1.2, delay: reduced ? 0 : delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function ScrollCue() {
  const { hero } = useMessages();
  const started = useIntroStarted();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  return (
    <div
      ref={ref}
      className={cx(
        "flex h-[72px] items-center justify-center",
        !inView && "[&_path]:[animation-play-state:paused]",
      )}
    >
      <motion.a
        href="#story"
        aria-label={hero.scrollCue}
        initial={!reduced && { opacity: 0, y: -6 }}
        animate={started || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 }}
        transition={{ duration: 1, delay: reduced ? 0 : 1.6, ease: EASE }}
        className="grid h-11 w-9 place-items-center rounded-full text-muted-foreground transition-colors duration-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <svg
          viewBox="0 0 14 22"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[22px] w-[14px]"
        >
          <path d="M3 3l4 3.5L11 3" className="animate-[cue_2.4s_ease-in-out_infinite]" />
          <path d="M3 9l4 3.5L11 9" className="animate-[cue_2.4s_ease-in-out_0.25s_infinite]" />
          <path d="M3 15l4 3.5L11 15" className="animate-[cue_2.4s_ease-in-out_0.5s_infinite]" />
        </svg>
      </motion.a>
    </div>
  );
}

export function Hero() {
  const { hero } = useMessages();
  const { rtl } = useLocale();
  // Entrances slide in from the reading start: from the right in Arabic.
  const fromStart = rtl ? 24 : -24;
  return (
    <>
      <section
        aria-labelledby="hero-title"
        className="group/hero relative isolate flex h-[calc(100svh-72px)] max-h-[64vw] min-h-[600px] flex-col overflow-hidden rounded-b-[32px] bg-muted max-sm:max-h-none sm:rounded-b-[44px]"
      >
        <svg aria-hidden className="absolute size-0">
          <filter id="card-duotone" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0.3 0.59 0.11 0 0 0.3 0.59 0.11 0 0 0.3 0.59 0.11 0 0 0 0 0 1 0"
            />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.04 0.36 1" />
              <feFuncG type="table" tableValues="0.11 0.3 0.83" />
              <feFuncB type="table" tableValues="0.08 0.16 0.46" />
            </feComponentTransfer>
          </filter>
        </svg>
        <FlowField sources={SOURCES} className="-z-10" />
        <div className="absolute inset-0 -z-20 opacity-0 group-has-[[data-failed]]/hero:opacity-100">
          <HeroImage sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover" />
        </div>
        <p
          aria-hidden
          lang="en"
          dir="ltr"
          data-fade-into
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 translate-y-[0.16em] text-center font-display text-[16.4vw] leading-[0.8] font-semibold tracking-[-0.045em] whitespace-nowrap text-white mix-blend-overlay select-none"
        >
          <Wordmark text="Stories Book" />
        </p>
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-start justify-between px-5 pt-[118px] sm:px-8 lg:px-10 lg:pt-[128px]">
          <div className="max-w-[34rem]">
            <h1
              id="hero-title"
              className="font-display text-[clamp(44px,5vw,80px)] leading-[0.98] font-medium tracking-[-0.035em]"
            >
              <Entrance delay={0.35} x={fromStart} y={0}>
                {hero.titleStart}
              </Entrance>{" "}
              <Entrance delay={0.45} x={fromStart} y={0} className="pb-[0.08em] italic text-gold">
                {hero.titleAccent}
              </Entrance>
            </h1>
            <Entrance delay={0.6}>
              <p className="mt-5 max-w-[27rem] text-[16px] leading-[1.55] text-pretty text-foreground">
                {hero.lead}
              </p>
            </Entrance>
            <Entrance delay={0.72} className="mt-7">
              <PillLink href="#start">{hero.cta}</PillLink>
            </Entrance>
          </div>
          <Entrance delay={0.85} x={-fromStart} y={0} className="hidden md:block">
            <a
              href="#how-it-works"
              className="group relative block w-[clamp(270px,21vw,316px)] rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <span
                aria-hidden
                className="absolute inset-x-[8%] -bottom-[14px] h-10 rounded-b-[24px] bg-[#e8dfcc] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-1 dark:bg-[#0a1a14]"
              />
              <span className="relative block rounded-[28px] bg-[#fffdf8] p-[5px] shadow-[0_24px_48px_-28px_rgb(20_52_42/0.45)] dark:bg-[#163329] dark:shadow-[0_24px_48px_-28px_rgb(0_0_0/0.9)]">
                <span className="relative block aspect-[16/10] overflow-hidden rounded-[23px] bg-[#0b1d16]">
                  <HeroImage
                    sizes="480px"
                    className="origin-[52%_62%] scale-[2.6] object-cover [filter:url(#card-duotone)] transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[2.8]"
                  />
                  <span className="absolute inset-0 bg-[linear-gradient(to_top,rgb(8_26_19/0.88)_8%,rgb(8_26_19/0.35)_55%,rgb(8_26_19/0.08))]" />
                  <span className="absolute start-3.5 top-3.5 rounded-full bg-white/14 px-2.5 py-1 text-[12px] font-medium text-white backdrop-blur-md">
                    {hero.cardChapter}
                  </span>{" "}
                  <span className="absolute inset-x-4 bottom-3.5">
                    <span className="block font-display text-[20px] leading-tight font-medium tracking-[-0.02em] text-white">
                      {hero.cardTitle}
                    </span>{" "}
                    <span className="mt-0.5 block text-[13px] text-white/70">{hero.cardMeta}</span>
                  </span>
                </span>
              </span>
            </a>
          </Entrance>
        </div>
      </section>
      <ScrollCue />
    </>
  );
}
