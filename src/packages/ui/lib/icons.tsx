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

export function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg {...STROKE} className={cx("size-4", className)}>
      <path d="M4.5 11.5l7-7M6 4.5h5.5V10" />
    </svg>
  );
}

export function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg {...STROKE} className={cx("size-4", flip && "rotate-180")}>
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

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-1 -1 27 16"
      aria-hidden
      className={cx("h-6 w-auto", className)}
      fill="currentColor"
    >
      <circle cx="7.4" cy="7" r="7" opacity="0.18" />
      <circle cx="12.1" cy="7" r="7" opacity="0.38" />
      <circle cx="18" cy="7" r="7" />
    </svg>
  );
}
