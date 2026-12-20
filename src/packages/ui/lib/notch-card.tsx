import { type ReactNode, useLayoutEffect, useRef } from "react";
import { cx } from "./cx";
import { type Notch, notchPath } from "./notch-path";

interface NotchCardProps {
  radius?: number;
  notch?: Notch;
  className?: string;
  children: ReactNode;
}

/** A rounded card with a notch cut out of one corner, re-cut whenever its size changes. */
export function NotchCard({ radius = 28, notch, className, children }: NotchCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const { corner, width, height, radius: notchRadius, inner } = notch ?? {};
  useLayoutEffect(() => {
    const element = card.current;
    if (!element) return;
    const cut = () => {
      const { offsetWidth, offsetHeight } = element;
      if (!offsetWidth || !offsetHeight) return;
      const shape =
        corner && width !== undefined && height !== undefined && notchRadius !== undefined
          ? { corner, width, height, radius: notchRadius, inner }
          : undefined;
      element.style.clipPath = `path('${notchPath(offsetWidth, offsetHeight, radius, shape)}')`;
    };
    cut();
    const observer = new ResizeObserver(cut);
    observer.observe(element);
    return () => observer.disconnect();
  }, [radius, corner, width, height, notchRadius, inner]);
  return (
    <div ref={card} className={cx("overflow-hidden", className)} style={{ borderRadius: radius }}>
      {children}
    </div>
  );
}
