import { animate, useMotionValue, useMotionValueEvent } from "motion/react";
import { useState } from "react";
import { useReducedMotion } from "../../motion-kit/index";

// Where each card of a looping, draggable stack sits. Sizes are fractions of the card.

export interface Pose {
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

/** `value` wrapped into 0..count. */
export function wrap(value: number, count: number) {
  return ((value % count) + count) % count;
}

/**
 * Where a card sits `offset` places behind the front of a looping stack of `count`.
 * The last step of the loop throws the front card aside and slides it in at the back.
 */
export function poseAt(offset: number, count: number): Pose {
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

/** Opacity of a card's caption: shown only while it is at the front. */
export function captionAt(offset: number, count: number) {
  if (offset < 0.5) return 1 - 2 * offset;
  if (offset > count - 0.5) return (offset - (count - 0.5)) * 2;
  return 0;
}

/** The position of a looping stack: which card is in front, and how to move it. */
export function useCardStack(count: number) {
  const reduced = useReducedMotion();
  const position = useMotionValue(0);
  const [active, setActive] = useState(0);
  useMotionValueEvent(position, "change", (value) => {
    const next = wrap(Math.round(value), count);
    setActive((current) => (current === next ? current : next));
  });
  const settle = (target: number) => {
    animate(
      position,
      target,
      reduced ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 22, mass: 1 },
    );
  };
  return {
    position,
    active,
    settle,
    go: (delta: number) => settle(Math.round(position.get()) + delta),
    /** Bring `index` to the front by the shortest way round. */
    select: (index: number) => {
      const from = Math.round(position.get());
      let delta = wrap(index - from, count);
      if (delta > count / 2) delta -= count;
      settle(from + delta);
    },
  };
}

export type CardStackState = ReturnType<typeof useCardStack>;
