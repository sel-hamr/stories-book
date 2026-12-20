import { type ReactNode, useLayoutEffect, useRef } from "react";
import { cx } from "./cx";
import { type Notch, notchPath } from "./notch-path";

interface NotchCardProps {
  radius?: number;
  notch?: Notch;
  className?: string;
  children: ReactNode;
}

const MIRRORED: Record<Notch["corner"], Notch["corner"]> = {
  tl: "tr",
  tr: "tl",
  bl: "br",
  br: "bl",
};

/**
 * A rounded card with a notch cut out of one corner, re-cut whenever its size changes.
 * `corner` is the left-to-right corner: under dir="rtl" the notch moves to the mirrored corner,
 * like the logical `start`/`end` classes of whatever sits in it.
 */
export function NotchCard({ radius = 28, notch, className, children }: NotchCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const { corner, width, height, radius: notchRadius, inner } = notch ?? {};
  useLayoutEffect(() => {
    const element = card.current;
    if (!element) return;
    const cut = () => {
      const { offsetWidth, offsetHeight } = element;
      if (!offsetWidth || !offsetHeight) return;
      const rtl = getComputedStyle(element).direction === "rtl";
      const shape =
        corner && width !== undefined && height !== undefined && notchRadius !== undefined
          ? { corner: rtl ? MIRRORED[corner] : corner, width, height, radius: notchRadius, inner }
          : undefined;
      element.style.clipPath = `path('${notchPath(offsetWidth, offsetHeight, radius, shape)}')`;
    };
    cut();
    const observer = new ResizeObserver(cut);
    observer.observe(element);
    // The language switch flips <html dir> in place; re-cut so the notch follows.
    const direction = new MutationObserver(cut);
    direction.observe(document.documentElement, { attributeFilter: ["dir"] });
    return () => {
      observer.disconnect();
      direction.disconnect();
    };
  }, [radius, corner, width, height, notchRadius, inner]);
  return (
    <div ref={card} className={cx("overflow-hidden", className)} style={{ borderRadius: radius }}>
      {children}
    </div>
  );
}
