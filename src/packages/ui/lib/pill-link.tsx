import type { ReactNode } from "react";
import { cx } from "./cx";

const EASE_OUT = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const ARROW = cx("transition-transform duration-500", EASE_OUT);

function Arrows() {
  return (
    <svg
      viewBox="0 0 30 16"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-[30px] rtl:-scale-x-100"
    >
      <path
        d="M3.5 2.5l5.5 5.5-5.5 5.5"
        opacity="0.22"
        className={cx(ARROW, "group-hover:-translate-x-[2px]")}
      />
      <path d="M12 2.5l5.5 5.5-5.5 5.5" opacity="0.48" className={ARROW} />
      <path d="M20.5 2.5l5.5 5.5-5.5 5.5" className={cx(ARROW, "group-hover:translate-x-[2px]")} />
    </svg>
  );
}

interface PillLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

/** The main call to action: a pill whose arrows spread apart on hover. */
export function PillLink({ href, children, className }: PillLinkProps) {
  return (
    <a
      href={href}
      className={cx(
        "group inline-flex items-center rounded-full font-medium whitespace-nowrap transition-[scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-[0.97]",
        EASE_OUT,
        "bg-background text-foreground shadow-[0_10px_30px_-18px_rgb(0_0_0/0.35)]",
        "h-14 gap-4 p-1.5 pe-7 text-[15px]",
        className,
      )}
    >
      <span className="grid h-full w-[74px] place-items-center rounded-full bg-sun text-[#14342a]">
        <Arrows />
      </span>
      {children}
    </a>
  );
}
