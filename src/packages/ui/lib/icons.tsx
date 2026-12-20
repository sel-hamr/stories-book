import { cx } from "./cx";

const STROKE = {
  viewBox: "0 0 16 16",
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "1.6",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

// Direction icons mirror under dir="rtl": "forward" points left in Arabic.
export function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg {...STROKE} className={cx("size-4 rtl:-scale-x-100", className)}>
      <path d="M4.5 11.5l7-7M6 4.5h5.5V10" />
    </svg>
  );
}

export function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg {...STROKE} className={cx("size-4 rtl:-scale-x-100", flip && "rotate-180")}>
      <path d="M6 3.5l4.5 4.5L6 12.5" />
    </svg>
  );
}

export function Check({ className }: { className?: string }) {
  return (
    <svg {...STROKE} strokeWidth="1.8" className={className}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

/** The Stories Book mark: an open book under a four-point star. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cx("h-7 w-auto", className)}>
      <path
        d="M16 1.5Q17 5.2 20.5 6 17 6.8 16 10.5 15 6.8 11.5 6 15 5.2 16 1.5Z"
        className="fill-coral dark:fill-sun"
      />
      <path
        d="M15 14.5C11.5 12.5 7 12 3 12.8V27C7 26.3 11.5 26.8 15 28.8ZM17 14.5C20.5 12.5 25 12 29 12.8V27C25 26.3 20.5 26.8 17 28.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** The mark with the name set in Fraunces. Size it with a font size. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-[0.4em] text-[20px]", className)}>
      <LogoMark className="h-[1.45em] -translate-y-[0.06em]" />
      {/* The brand name stays in Latin type, even on Arabic pages. */}
      <span
        lang="en"
        className="font-display leading-none font-semibold tracking-[-0.02em] whitespace-nowrap"
      >
        Stories Book
      </span>
    </span>
  );
}
