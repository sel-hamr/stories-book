import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { Reveal, useReducedMotion } from "../../motion-kit/index";
import { Chevron, CONTAINER, cx, NotchCard, Picture } from "../../ui/index";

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

interface Pose {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
  dim: number;
  z: number;
}

const SLOTS: Pose[] = [
  { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, dim: 0, z: 0 },
  { x: 0.1, y: 0.03, rotate: 8, scale: 0.94, opacity: 1, dim: 0.3, z: 0 },
  { x: -0.09, y: 0.05, rotate: -9, scale: 0.88, opacity: 1, dim: 0.5, z: 0 },
  { x: -0.05, y: 0.06, rotate: -5, scale: 0.8, opacity: 0, dim: 0.6, z: 0 },
];

const THROWN: Pose = { x: -1.22, y: -0.04, rotate: -16, scale: 0.95, opacity: 1, dim: 0, z: 0 };

function easeInOut(value: number) {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(value, 0), 1));
}

function mix(from: Pose, to: Pose, amount: number, z: number): Pose {
  return {
    x: from.x + (to.x - from.x) * amount,
    y: from.y + (to.y - from.y) * amount,
    rotate: from.rotate + (to.rotate - from.rotate) * amount,
    scale: from.scale + (to.scale - from.scale) * amount,
    opacity: from.opacity + (to.opacity - from.opacity) * amount,
    dim: from.dim + (to.dim - from.dim) * amount,
    z,
  };
}

/**
 * Where a card sits `offset` places behind the front of a looping stack of `count`.
 * The last step of the loop throws the front card aside and slides it in at the back.
 */
function poseAt(offset: number, count: number): Pose {
  const front = SLOTS[0];
  const back = SLOTS[3];
  if (offset > count - 1) {
    const rest = count - offset;
    return rest <= 0.5
      ? mix(front, THROWN, easeInOut(rest / 0.5), 200)
      : mix(THROWN, back, easeInOut((rest - 0.5) / 0.5), 0);
  }
  const slot = Math.floor(offset);
  return mix(
    SLOTS[Math.min(slot, 3)],
    SLOTS[Math.min(slot + 1, 3)],
    offset - slot,
    Math.round(100 - 10 * offset),
  );
}

interface CardProps {
  index: number;
  position: MotionValue<number>;
  size: { w: number; h: number };
}

function Card({ index, position, size }: CardProps) {
  const { common, showcase } = useMessages();
  // The stack is drawn for left-to-right reading; Arabic mirrors where cards fan out and fly.
  const side = useLocale().rtl ? -1 : 1;
  const count = SHOTS.length;
  const shot = showcase.shots[index];
  const offset = useTransform(position, (value) => (((index - value) % count) + count) % count);
  const x = useTransform(offset, (value) => side * poseAt(value, count).x * size.w);
  const y = useTransform(offset, (value) => poseAt(value, count).y * size.h);
  const rotate = useTransform(offset, (value) => side * poseAt(value, count).rotate);
  const scale = useTransform(offset, (value) => poseAt(value, count).scale);
  const opacity = useTransform(offset, (value) => poseAt(value, count).opacity);
  const zIndex = useTransform(offset, (value) => poseAt(value, count).z);
  const dim = useTransform(offset, (value) => poseAt(value, count).dim);
  const caption = useTransform(offset, (value) =>
    value < 0.5 ? 1 - 2 * value : value > count - 0.5 ? (value - (count - 0.5)) * 2 : 0,
  );
  return (
    <motion.div
      style={{ x, y, rotate, scale, opacity, zIndex }}
      className="pointer-events-none absolute inset-0 will-change-transform"
    >
      <NotchCard
        radius={30}
        notch={{ corner: "tl", width: 70, height: 58, radius: 20 }}
        className="absolute inset-0 bg-[#0b1d16] shadow-[0_30px_60px_-30px_rgb(20_52_42/0.5)]"
      >
        <Picture
          name={SHOTS[index]}
          sizes="(min-width: 768px) 26vw, 70vw"
          draggable={false}
          className="object-cover select-none"
        />
        <motion.span
          aria-hidden
          style={{ opacity: dim }}
          className="absolute inset-0 bg-[#0b1d16]"
        />
        <motion.span
          style={{ opacity: caption }}
          className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-[18px] bg-black/35 px-4 py-3 text-white backdrop-blur-xl"
        >
          <span>
            <span className="block font-display text-[15px] font-medium">{shot.style}</span>
            <span className="block text-[12px] text-white/80">{shot.mood}</span>
          </span>
          <span className="shrink-0 text-[12px] whitespace-nowrap text-white/80 tabular-nums">
            {format(common.countOf, { index: index + 1, count })}
          </span>
        </motion.span>
      </NotchCard>
    </motion.div>
  );
}

export function Showcase() {
  const { common, showcase } = useMessages();
  const { rtl } = useLocale();
  const reduced = useReducedMotion();
  const position = useMotionValue(0);
  const [active, setActive] = useState(0);
  const [size, setSize] = useState({ w: 320, h: 400 });
  const stackRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, x: 0, start: 0, last: 0, time: 0, v: 0 });
  const sectionRef = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 120, damping: 16 });
  const rotateY = useSpring(tiltY, { stiffness: 120, damping: 16 });
  const { scrollYProgress: progress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const lineOneX = useTransform(progress, [0, 1], rtl ? ["5%", "-4%"] : ["-5%", "4%"]);
  const lineTwoX = useTransform(progress, [0, 1], rtl ? ["-5%", "4%"] : ["5%", "-4%"]);
  const stackRotate = useTransform(progress, [0, 1], rtl ? [10, 3] : [-10, -3]);
  useMotionValueEvent(position, "change", (value) => {
    const count = SHOTS.length;
    const next = ((Math.round(value) % count) + count) % count;
    setActive((current) => (current === next ? current : next));
  });
  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const observer = new ResizeObserver(() =>
      setSize({ w: stack.offsetWidth, h: stack.offsetHeight }),
    );
    observer.observe(stack);
    return () => observer.disconnect();
  }, []);
  const settle = (target: number) => {
    animate(
      position,
      target,
      reduced ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 22, mass: 1 },
    );
  };
  const go = (delta: number) => settle(Math.round(position.get()) + delta);
  const release = () => {
    const state = drag.current;
    if (!state.active) return;
    state.active = false;
    const fling = Math.max(-0.6, Math.min(0.6, -(0.35 * state.v * (rtl ? -1 : 1))));
    settle(Math.round(position.get() + fling));
  };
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
        <div
          onPointerMove={(event) => {
            ((event) => {
              if (event.pointerType !== "mouse") return;
              const rect = event.currentTarget.getBoundingClientRect();
              const px = (event.clientX - rect.left) / rect.width - 0.5;
              const py = (event.clientY - rect.top) / rect.height - 0.5;
              if (!reduced) {
                tiltY.set(14 * px);
                tiltX.set(-(10 * py));
              }
              const cursor = cursorRef.current;
              if (cursor) {
                cursor.style.transform = `translate(${event.clientX - rect.left}px, ${event.clientY - rect.top}px)`;
              }
            })(event);
            ((event) => {
              const state = drag.current;
              if (!state.active) return;
              const now = performance.now();
              const elapsed = Math.max(1, now - state.time);
              state.v = ((event.clientX - state.last) / elapsed) * 0.6 + 0.4 * state.v;
              state.last = event.clientX;
              state.time = now;
              const travel = (event.clientX - state.x) * (rtl ? -1 : 1);
              position.set(state.start - travel / (1.15 * size.w));
            })(event);
          }}
          onPointerDown={(event) => {
            if (!reduced) {
              position.stop();
              drag.current = {
                active: true,
                x: event.clientX,
                start: position.get(),
                last: event.clientX,
                time: performance.now(),
                v: 0,
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={() => {
            tiltX.set(0);
            tiltY.set(0);
            release();
          }}
          className="group/stage relative mx-auto -mt-[88px] w-[clamp(230px,25vw,390px)] cursor-grab touch-pan-y select-none [perspective:1400px] active:cursor-grabbing sm:-mt-[clamp(220px,30vw,470px)] md:-mt-[clamp(260px,26vw,440px)]"
        >
          <motion.div
            ref={stackRef}
            style={{ rotate: reduced ? (rtl ? 6 : -6) : stackRotate, rotateX, rotateY }}
            className="relative aspect-[4/5]"
          >
            {SHOTS.map((name, index) => (
              <Card key={name} index={index} position={position} size={size} />
            ))}
          </motion.div>
          <span
            ref={cursorRef}
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 z-[300] -mt-5 -ml-8 hidden rounded-full bg-sun px-3 py-1.5 text-[12px] font-medium text-[#14342a] opacity-0 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.4)] transition-opacity duration-300 group-hover/stage:opacity-100 pointer-fine:block"
          >
            {common.drag}
          </span>
        </div>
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
