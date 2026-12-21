"use client";

import { cx } from "./cx";

// Stacked backdrop blurs, each masked to a band: the page gets softer towards the top edge.
const BLUR_STEPS = [0.5, 1, 2, 4, 8, 16];

/** The soft blur behind a fixed header, faded in once the page scrolls. */
export function HeaderBackdrop({ scrolled }: { scrolled: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[150px]">
      {BLUR_STEPS.map((blur, index) => {
        const step = 100 / (BLUR_STEPS.length + 1);
        const filter = `blur(${scrolled ? blur : 0}px)`;
        const mask = `linear-gradient(to top, transparent ${index * step}%, black ${(index + 1) * step}%, black ${(index + 2) * step}%, transparent ${(index + 3) * step}%)`;
        return (
          <div
            key={blur}
            className="absolute inset-0 transition-[backdrop-filter,-webkit-backdrop-filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backdropFilter: filter,
              WebkitBackdropFilter: filter,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
      <div
        className={cx(
          "absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--background)_78%,transparent),color-mix(in_srgb,var(--background)_46%,transparent)_42%,color-mix(in_srgb,var(--background)_12%,transparent)_74%,transparent)] transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
