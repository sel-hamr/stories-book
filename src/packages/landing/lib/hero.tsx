import { AnimatePresence, motion, useInView } from "motion/react";
import { type ReactNode, useRef, useState } from "react";
import { FlowField } from "../../flow-field/index";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { EASE, useIntroStarted, useReducedMotion } from "../../motion-kit/index";
import { cx, PillLink } from "../../ui/index";
import { CardStack } from "./card-stack";
import { useCardStack } from "./card-stack-state";
import { STORY_IMAGES, storySources, useStoryRotation } from "./hero-rotation";
import { StoryCard, StoryDots, StoryImage } from "./hero-stories";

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
  const { common, hero } = useMessages();
  const { rtl } = useLocale();
  const started = useIntroStarted();
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const visible = useInView(sectionRef);
  const count = STORY_IMAGES.length;
  const stack = useCardStack(count);
  const auto = started && !reduced;
  const rotation = useStoryRotation({ stack, auto, visible });
  const index = stack.active;
  // Only a change the visitor asked for is announced; the automatic rotation stays quiet.
  const [announce, setAnnounce] = useState("");
  const select = (next: number) => {
    stack.select(next);
    setAnnounce(
      format(hero.storyAnnounce, { title: hero.stories[next].title, index: next + 1, count }),
    );
  };
  // Entrances slide in from the reading start: from the right in Arabic.
  const fromStart = rtl ? 24 : -24;
  return (
    <>
      <section
        ref={sectionRef}
        aria-labelledby="hero-title"
        className="group/hero relative isolate flex h-[calc(100svh-72px)] max-h-[64vw] min-h-[600px] flex-col overflow-hidden rounded-b-[32px] bg-muted max-sm:max-h-none sm:rounded-b-[44px]"
      >
        <FlowField sources={storySources(index)} next={storySources(index + 1)} className="-z-10" />
        <div className="absolute inset-0 -z-20 opacity-0 group-has-[[data-failed]]/hero:opacity-100">
          <AnimatePresence initial={false}>
            <motion.div
              key={index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 1.2, ease: EASE }}
              className="absolute inset-0"
            >
              <StoryImage
                index={index}
                sizes="(max-width: 1440px) 100vw, 1440px"
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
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
            <div {...rotation.holdProps} className="w-[clamp(220px,18vw,280px)]">
              <CardStack
                count={count}
                stack={stack}
                renderCard={(at, caption) => <StoryCard index={at} caption={caption} />}
                dragLabel={common.drag}
                tilt={rtl ? 4 : -4}
                aspectClassName="aspect-[4/5]"
              />
              <StoryDots
                titles={hero.stories.map((item) => item.title)}
                index={index}
                progress={rotation.progress}
                auto={auto}
                label={hero.storiesLabel}
                showStory={hero.showStory}
                onSelect={select}
                className="mt-8 justify-center text-foreground/70"
              />
            </div>
          </Entrance>
          <p aria-live="polite" className="sr-only">
            {announce}
          </p>
        </div>
      </section>
      <ScrollCue />
    </>
  );
}
