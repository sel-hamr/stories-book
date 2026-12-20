import { animate, useMotionValue } from "motion/react";
import { type FocusEvent, useEffect, useState } from "react";
import type { CardStackState } from "./card-stack-state";

const INTERVAL_S = 6;

/**
 * One photo per sample Story, in the same order as `hero.stories` in the dictionaries.
 * `crop` frames the child on the portrait card: the object position over the cover image.
 */
export const STORY_IMAGES = [
  { name: "hero", crop: "60% 50%" },
  { name: "hero-lights", crop: "52% 50%" },
  { name: "hero-dog", crop: "66% 50%" },
  { name: "hero-lamp", crop: "50% 50%" },
  { name: "hero-toddler", crop: "64% 50%" },
];

export function storySources(index: number) {
  const { name } = STORY_IMAGES[index % STORY_IMAGES.length];
  return {
    light: `/media/${name}-light.jpg`,
    dark: `/media/${name}-dark.jpg`,
    mask: `/media/${name}-mask.png`,
  };
}

interface RotationOptions {
  stack: CardStackState;
  /** False with reduced motion or before the page has finished its entrance. */
  auto: boolean;
  /** False while the hero is off screen. */
  visible: boolean;
}

/**
 * Throws the front Story to the back every few seconds. Holds while the visitor hovers, drags or
 * focuses the stack and while the tab is hidden; `progress` (0..1) fills toward the next change.
 */
export function useStoryRotation({ stack, auto, visible }: RotationOptions) {
  const [held, setHeld] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const progress = useMotionValue(0);
  const running = auto && visible && !held && !tabHidden;
  const { active, go } = stack;

  useEffect(() => {
    const update = () => setTabHidden(document.visibilityState === "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // A new card in front, however it got there, starts a fresh interval.
  // biome-ignore lint/correctness/useExhaustiveDependencies: restart on every change of `active`
  useEffect(() => {
    progress.set(0);
  }, [active, progress]);

  useEffect(() => {
    if (!running) return;
    const controls = animate(progress, 1, {
      duration: INTERVAL_S * (1 - progress.get()),
      ease: "linear",
      onComplete: () => go(1),
    });
    return () => controls.stop();
  }, [running, active, go, progress]);

  return {
    progress,
    /** Spread on the element whose hover or focus holds the rotation. */
    holdProps: {
      onPointerEnter: () => setHeld(true),
      onPointerLeave: () => setHeld(false),
      onFocus: () => setHeld(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      },
    },
  };
}
