import { type MotionValue, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useLocale } from "../../i18n/client";
import { useReducedMotion } from "../../motion-kit/index";
import { cx, NotchCard } from "../../ui/index";
import { type CardStackState, captionAt, poseAt, wrap } from "./card-stack-state";

interface StackCardProps {
  index: number;
  count: number;
  position: MotionValue<number>;
  size: { w: number; h: number };
  notched: boolean;
  children: (caption: MotionValue<number>) => ReactNode;
}

function StackCard({ index, count, position, size, notched, children }: StackCardProps) {
  // The stack is drawn for left-to-right reading; Arabic mirrors where cards fan out and fly.
  const side = useLocale().rtl ? -1 : 1;
  const offset = useTransform(position, (value) => wrap(index - value, count));
  const x = useTransform(offset, (value) => side * poseAt(value, count).x * size.w);
  const y = useTransform(offset, (value) => poseAt(value, count).y * size.h);
  const rotate = useTransform(offset, (value) => side * poseAt(value, count).rotate);
  const scale = useTransform(offset, (value) => poseAt(value, count).scale);
  const opacity = useTransform(offset, (value) => poseAt(value, count).opacity);
  const zIndex = useTransform(offset, (value) => poseAt(value, count).z);
  const dim = useTransform(offset, (value) => poseAt(value, count).dim);
  const caption = useTransform(offset, (value) => captionAt(value, count));
  return (
    <motion.div
      style={{ x, y, rotate, scale, opacity, zIndex }}
      className="pointer-events-none absolute inset-0 will-change-transform"
    >
      <NotchCard
        radius={30}
        notch={notched ? { corner: "tl", width: 70, height: 58, radius: 20 } : undefined}
        className="absolute inset-0 bg-[#0b1d16] shadow-[0_30px_60px_-30px_rgb(20_52_42/0.5)]"
      >
        {children(caption)}
        <motion.span
          aria-hidden
          style={{ opacity: dim }}
          className="absolute inset-0 bg-[#0b1d16]"
        />
      </NotchCard>
    </motion.div>
  );
}

interface CardStackProps {
  count: number;
  stack: CardStackState;
  /** Card content. `caption` is 1 while the card is in front and fades as it leaves. */
  renderCard: (index: number, caption: MotionValue<number>) => ReactNode;
  dragLabel: string;
  /** Resting tilt of the whole stack, in degrees (mirrored in Arabic). */
  tilt?: MotionValue<number> | number;
  /** Sizing and placement of the stage. */
  className?: string;
  /** Shape of one card. */
  aspectClassName?: string;
  onDragStart?: () => void;
  /** Cut a notch into each card's top corner. */
  notched?: boolean;
}

/** A looping stack of cards: drag sideways to throw the front card to the back. */
export function CardStack({
  count,
  stack,
  renderCard,
  dragLabel,
  tilt = 0,
  className,
  aspectClassName = "aspect-[4/5]",
  onDragStart,
  notched = true,
}: CardStackProps) {
  const { rtl } = useLocale();
  const reduced = useReducedMotion();
  const { position, settle } = stack;
  const [size, setSize] = useState({ w: 320, h: 400 });
  const stackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const drag = useRef({ active: false, x: 0, start: 0, last: 0, time: 0, v: 0 });
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 120, damping: 16 });
  const rotateY = useSpring(tiltY, { stiffness: 120, damping: 16 });
  useEffect(() => {
    const element = stackRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setSize({ w: element.offsetWidth, h: element.offsetHeight }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const release = () => {
    const state = drag.current;
    if (!state.active) return;
    state.active = false;
    const fling = Math.max(-0.6, Math.min(0.6, -(0.35 * state.v * (rtl ? -1 : 1))));
    settle(Math.round(position.get() + fling));
  };
  return (
    <div
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.pointerType === "mouse") {
          if (!reduced) {
            tiltY.set(14 * ((event.clientX - rect.left) / rect.width - 0.5));
            tiltX.set(-(10 * ((event.clientY - rect.top) / rect.height - 0.5)));
          }
          const cursor = cursorRef.current;
          if (cursor) {
            cursor.style.transform = `translate(${event.clientX - rect.left}px, ${event.clientY - rect.top}px)`;
          }
        }
        const state = drag.current;
        if (!state.active) return;
        const now = performance.now();
        const elapsed = Math.max(1, now - state.time);
        state.v = ((event.clientX - state.last) / elapsed) * 0.6 + 0.4 * state.v;
        state.last = event.clientX;
        state.time = now;
        const travel = (event.clientX - state.x) * (rtl ? -1 : 1);
        position.set(state.start - travel / (1.15 * size.w));
      }}
      onPointerDown={(event) => {
        if (reduced || event.button !== 0) return;
        position.stop();
        onDragStart?.();
        drag.current = {
          active: true,
          x: event.clientX,
          start: position.get(),
          last: event.clientX,
          time: performance.now(),
          v: 0,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={() => {
        tiltX.set(0);
        tiltY.set(0);
        release();
      }}
      className={cx(
        "group/stage relative cursor-grab touch-pan-y select-none [perspective:1400px] active:cursor-grabbing",
        className,
      )}
    >
      <motion.div
        ref={stackRef}
        style={{ rotate: tilt, rotateX, rotateY }}
        className={cx("relative", aspectClassName)}
      >
        {Array.from({ length: count }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the cards are a fixed, ordered set
          <StackCard
            key={index}
            index={index}
            count={count}
            position={position}
            size={size}
            notched={notched}
          >
            {(caption) => renderCard(index, caption)}
          </StackCard>
        ))}
      </motion.div>
      <span
        ref={cursorRef}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 z-[300] -mt-5 -ml-8 hidden rounded-full bg-sun px-3 py-1.5 text-[12px] font-medium text-[#14342a] opacity-0 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.4)] transition-opacity duration-300 group-hover/stage:opacity-100 pointer-fine:block"
      >
        {dragLabel}
      </span>
    </div>
  );
}
