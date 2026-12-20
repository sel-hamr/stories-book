import { type MotionValue, motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { Reveal, useReducedMotion } from "../../motion-kit/index";
import { Chevron, CONTAINER, cx, NotchCard, Picture } from "../../ui/index";
import { CardStack } from "./card-stack";
import { useCardStack } from "./card-stack-state";

// Sample artwork in the spirit of each Illustration Style; the real list is kept by an Admin.
// In the same order as `showcase.shots` in the dictionaries.
const SHOTS = [
  "style-watercolor",
  "style-cartoon",
  "style-paper",
  "style-classic",
  "style-clay",
  "style-ink",
];

function ShotCard({ index, caption }: { index: number; caption: MotionValue<number> }) {
  const { common, showcase } = useMessages();
  const shot = showcase.shots[index];
  return (
    <>
      <Picture
        name={SHOTS[index]}
        sizes="(min-width: 768px) 26vw, 70vw"
        draggable={false}
        className="object-cover select-none"
      />
      <motion.span
        style={{ opacity: caption }}
        className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between rounded-[18px] bg-black/35 px-4 py-3 text-white backdrop-blur-xl"
      >
        <span>
          <span className="block font-display text-[15px] font-medium">{shot.style}</span>
          <span className="block text-[12px] text-white/80">{shot.mood}</span>
        </span>
        <span className="shrink-0 text-[12px] whitespace-nowrap text-white/80 tabular-nums">
          {format(common.countOf, { index: index + 1, count: SHOTS.length })}
        </span>
      </motion.span>
    </>
  );
}

export function Showcase() {
  const { common, showcase } = useMessages();
  const { rtl } = useLocale();
  const reduced = useReducedMotion();
  const stack = useCardStack(SHOTS.length);
  const { active, go } = stack;
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress: progress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const lineOneX = useTransform(progress, [0, 1], rtl ? ["5%", "-4%"] : ["-5%", "4%"]);
  const lineTwoX = useTransform(progress, [0, 1], rtl ? ["-5%", "4%"] : ["5%", "-4%"]);
  const stackRotate = useTransform(progress, [0, 1], rtl ? [10, 3] : [-10, -3]);
  const shot = showcase.shots[active];
  return (
    <section
      ref={sectionRef}
      id="styles"
      aria-labelledby="styles-title"
      className="relative overflow-hidden py-24 sm:py-32"
    >
      <div className={CONTAINER}>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-stretch sm:justify-between">
          <Reveal>
            <div className="grid size-[176px] place-items-center rounded-full bg-sun p-5 text-center text-[#14342a] [&_p:last-child]:text-[#14342a]/70">
              <div>
                <p className="font-display text-[46px] leading-none font-medium tracking-[-0.03em]">
                  {showcase.pagesCount}
                </p>
                <p className="mx-auto mt-2 max-w-[8rem] text-[13px] leading-snug text-muted-foreground">
                  {showcase.pagesLabel}
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="w-full sm:w-auto">
            <NotchCard
              radius={28}
              notch={{ corner: "bl", width: 104, height: 66, radius: 18 }}
              className="relative grid h-[176px] w-full grid-cols-[80px_1fr] gap-5 bg-muted p-6 sm:w-[400px]"
            >
              <p className="font-display text-[46px] leading-none font-medium tracking-[-0.03em]">
                1
              </p>
              <div className="flex flex-col justify-between">
                <p className="font-display text-[18px] leading-snug font-medium tracking-[-0.01em]">
                  {showcase.styleTitle}
                </p>
                <p className="text-[14px] leading-snug text-muted-foreground">
                  {showcase.styleBody}
                </p>
              </div>
            </NotchCard>
          </Reveal>
        </div>
        <h2
          id="styles-title"
          className="relative mt-12 font-display text-[clamp(52px,11vw,196px)] leading-[0.94] font-medium tracking-[-0.04em] md:mt-6"
        >
          <motion.span style={{ x: reduced ? 0 : lineOneX }} className="block text-muted-display">
            {showcase.titleStart}
          </motion.span>{" "}
          <motion.span
            style={{ x: reduced ? 0 : lineTwoX }}
            className="block pb-[0.06em] text-end italic text-gold"
          >
            {showcase.titleAccent}
          </motion.span>
        </h2>
        <CardStack
          count={SHOTS.length}
          stack={stack}
          renderCard={(index, caption) => <ShotCard index={index} caption={caption} />}
          dragLabel={common.drag}
          tilt={reduced ? (rtl ? 6 : -6) : stackRotate}
          className="mx-auto -mt-[88px] w-[clamp(230px,25vw,390px)] sm:-mt-[clamp(220px,30vw,470px)] md:-mt-[clamp(260px,26vw,440px)]"
        />
        <div className="relative mx-auto mt-16 flex w-full max-w-[520px] items-center justify-between sm:mt-20">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={showcase.previous}
            className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-[scale,opacity] duration-300 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95"
          >
            <Chevron flip />
          </button>
          <div className="flex items-center gap-1.5" aria-hidden>
            {SHOTS.map((name, index) => (
              <span
                key={name}
                className={cx(
                  "h-1.5 rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  index === active ? "w-6 bg-foreground" : "w-1.5 bg-foreground/20",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={showcase.next}
            className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-[scale,opacity] duration-300 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95"
          >
            <Chevron />
          </button>
        </div>
        <p aria-live="polite" className="sr-only">
          {format(showcase.announce, {
            style: shot.style,
            index: active + 1,
            count: SHOTS.length,
          })}
        </p>
      </div>
    </section>
  );
}
