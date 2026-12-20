import Lenis from "lenis";
import { useEffect } from "react";
import { useReducedMotion } from "./reduced-motion";

let active: Lenis | null = null;

/** Freeze or release the smooth scroll, e.g. while a menu covers the page. */
export function lockScroll(locked: boolean) {
  if (locked) active?.stop();
  else active?.start();
}

export function useSmoothScroll() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
    active = lenis;
    return () => {
      active = null;
      lenis.destroy();
    };
  }, [reduced]);
}
