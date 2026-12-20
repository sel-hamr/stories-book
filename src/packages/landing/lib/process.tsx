import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion-kit/index";
import { Check, CONTAINER, cx, NotchCard, Picture, TITLE } from "../../ui/index";

const STEPS = [
  {
    title: "Add your child",
    body: "A first name, an age and what they love. Brothers, sisters and cousins can join too.",
  },
  {
    title: "Upload one photo",
    body: "It becomes an illustrated Avatar, then the photo is deleted straight away.",
  },
  {
    title: "Pick the story",
    body: "Start from a Theme or your own idea, then choose an Illustration Style and a Tone.",
  },
  {
    title: "Read it together",
    body: "Get an illustrated book of 8, 12 or 16 pages to read, download or have printed.",
  },
];

const PREMISE = "Adam, 6, finds a lantern that lights the way home through the forest";
const CHOICES = [
  { label: "Theme", value: "Lost and found" },
  { label: "Style", value: "Watercolor" },
  { label: "Tone", value: "Bedtime" },
];
const LAST = STEPS.length - 1;

export function Process() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: progress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const [scrolledStep, setScrolledStep] = useState(0);
  const [scrolledTyped, setScrolledTyped] = useState(0);
  const [scrolledTuned, setScrolledTuned] = useState(0);
  const step = reduced ? LAST : scrolledStep;
  const typed = reduced ? PREMISE.length : scrolledTyped;
  const tuned = reduced ? CHOICES.length : scrolledTuned;
  useMotionValueEvent(progress, "change", (value) => {
    if (!reduced) {
      setScrolledStep(Math.min(LAST, Math.floor(value * STEPS.length * 1.04)));
      setScrolledTyped(Math.round(Math.min(1, Math.max(0, (value - 0.02) / 0.2)) * PREMISE.length));
      setScrolledTuned(Math.round(Math.min(1, Math.max(0, (value - 0.5) / 0.2)) * CHOICES.length));
    }
  });
  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const content = contentRef.current;
    if (!section || !sticky || !content) return;
    const measure = () => {
      const gap = sticky.getBoundingClientRect().bottom - content.getBoundingClientRect().bottom;
      section.style.marginBottom = `${-Math.max(0, Math.round(gap))}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sticky);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);
  const blur = useTransform(progress, [0.02, 0.45, 0.88], [26, 9, 0]);
  const filter = useTransform(blur, (amount) =>
    reduced ? "none" : `blur(${amount}px) saturate(${1 - 0.015 * amount})`,
  );
  const scale = useTransform(progress, [0, 1], [1.16, 1]);
  const dots = useTransform(progress, [0.02, 0.5, 0.85], [0.9, 0.45, 0]);
  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="process-title"
      className="relative motion-safe:h-[400svh]"
    >
      <div
        ref={stickyRef}
        className="top-0 flex min-h-svh items-start pt-[100px] pb-10 motion-safe:sticky motion-safe:h-svh lg:items-center lg:py-0"
      >
        <div
          ref={contentRef}
          className={cx(CONTAINER, "grid items-center gap-10 lg:grid-cols-12 lg:gap-16")}
        >
          <div className="lg:col-span-5">
            <h2 id="process-title" className={TITLE}>
              From one photo <span className="pb-[0.06em] italic text-gold">to a whole book</span>
            </h2>
            <ol className="mt-6 flex flex-col gap-1 lg:mt-12">
              {STEPS.map((item, index) => {
                const active = reduced || index === step;
                return (
                  <li
                    key={item.title}
                    aria-current={active ? "step" : undefined}
                    className={cx(
                      "rounded-[24px] px-5 py-3.5 transition-[filter,opacity,background-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-6 sm:py-4",
                      active ? "bg-muted" : "opacity-60 blur-[1.2px]",
                    )}
                  >
                    <p className="flex items-baseline gap-3 font-display text-[20px] font-medium tracking-[-0.02em] sm:text-[24px]">
                      <span className="text-[14px] text-muted-foreground tabular-nums">
                        0{index + 1}
                      </span>
                      {item.title}
                    </p>
                    <p
                      className={cx(
                        "grid transition-[grid-template-rows,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        active || reduced
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0",
                      )}
                    >
                      <span className="overflow-hidden">
                        <span className="block max-w-[26rem] pt-2 text-[15px] leading-relaxed text-muted-foreground">
                          {item.body}
                        </span>
                      </span>
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="relative lg:col-span-7">
            <NotchCard
              radius={34}
              notch={{ corner: "br", width: 176, height: 62, radius: 20, inner: 35 }}
              className="relative aspect-[5/4] w-full bg-[#0b1d16] max-lg:aspect-auto max-lg:h-[46svh] max-lg:max-h-[46svh]"
            >
              <motion.div style={{ filter, scale }} className="absolute inset-0">
                <Picture
                  name="storybook"
                  alt="An illustrated storybook spread coming into focus"
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  className="object-cover"
                />
              </motion.div>
              <motion.span
                aria-hidden
                style={{ opacity: reduced ? 0 : dots }}
                className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgb(255_255_255/0.5)_1px,transparent_1.6px)] [background-size:7px_7px] mix-blend-overlay"
              />
              <div
                className={cx(
                  "absolute top-4 left-4 w-[min(240px,60%)] rounded-[18px] bg-[#0b1d16]/45 p-3 text-white backdrop-blur-xl transition-[opacity,translate,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  step >= 2
                    ? "blur-0 translate-y-0 opacity-100"
                    : "-translate-y-2 opacity-0 blur-sm",
                )}
              >
                {CHOICES.map((choice, index) => (
                  <div
                    key={choice.label}
                    className={cx(
                      "mt-2.5 flex items-center justify-between gap-3 rounded-full bg-white/10 py-1.5 pr-1.5 pl-3 text-[12px] transition-[opacity,filter] duration-500 first:mt-0",
                      index < tuned ? "opacity-100 blur-0" : "opacity-40 blur-[1px]",
                    )}
                  >
                    <span className="text-white/75">{choice.label}</span>
                    <span
                      className={cx(
                        "rounded-full px-2.5 py-1 font-medium transition-colors duration-500",
                        index < tuned ? "bg-sun text-[#14342a]" : "bg-white/15 text-white/70",
                      )}
                    >
                      {choice.value}
                    </span>
                  </div>
                ))}
              </div>
              <div
                className={cx(
                  "absolute top-4 right-4 flex items-center gap-2 rounded-full bg-sun px-3.5 py-2 text-[13px] font-medium text-[#14342a] transition-[opacity,translate,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  step >= LAST
                    ? "blur-0 translate-y-0 opacity-100"
                    : "-translate-y-2 opacity-0 blur-sm",
                )}
              >
                <Check className="size-3.5" />
                12 pages ready
              </div>
              <div
                className={cx(
                  "absolute top-4 right-4 flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-2 text-[13px] font-medium text-[#14342a] transition-[opacity,translate,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  step === 1
                    ? "blur-0 translate-y-0 opacity-100"
                    : "-translate-y-2 opacity-0 blur-sm",
                )}
              >
                <Check className="size-3.5" />
                Avatar drawn, photo deleted
              </div>
              <div className="absolute bottom-4 left-4 max-w-[calc(100%-212px)] rounded-[18px] bg-[#0b1d16]/45 px-4 py-3 text-[14px] text-white backdrop-blur-xl max-sm:right-4 max-sm:bottom-[74px] max-sm:max-w-none">
                <span className="text-white/90">{PREMISE.slice(0, typed)}</span>
                <span
                  aria-hidden
                  className={cx(
                    "ml-0.5 inline-block h-[1.05em] w-px translate-y-[0.15em] bg-white",
                    typed < PREMISE.length && "animate-pulse",
                  )}
                />
              </div>
            </NotchCard>
            <div className="absolute right-0 bottom-0 flex h-[54px] w-[168px] items-center gap-3 rounded-full bg-muted px-5">
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                {step + 1} of {STEPS.length}
              </span>
              <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
                <motion.span
                  style={{ scaleX: reduced ? 1 : progress }}
                  className="absolute inset-0 origin-left rounded-full bg-foreground"
                />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
