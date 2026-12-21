"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { NotchCard } from "./notch-card";
import { useOverlay } from "./use-overlay";

const EASE = [0.22, 1, 0.36, 1] as const;

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: string;
  /** Accessible name of the close button. */
  closeLabel: string;
  /** `wide` fits a two-column form on large screens. */
  size?: "default" | "wide";
  /** Decoration at the end of the header, on large screens only. */
  art?: ReactNode;
  children: ReactNode;
}

/**
 * A side sheet, like shadcn's Sheet: slides in from the side, over a dimmed backdrop. A close
 * button, Escape and a click outside close it. Focus moves in, and back out on close.
 *
 * The body has no bottom padding so a `sticky bottom-0` footer sits flush; give the footer
 * `pb-6 sm:pb-8`.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  closeLabel,
  size = "default",
  art,
  children,
}: DrawerProps) {
  const titleId = useId();
  const descriptionId = useId();
  const sheet = useRef<HTMLDivElement>(null);

  const mounted = useOverlay(open, onClose, sheet);
  if (!mounted) return null;
  // Slide in from the inline end: the right, or the left under dir="rtl".
  const from = document.documentElement.dir === "rtl" ? "-100%" : "100%";
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" data-lenis-prevent>
          <motion.div
            aria-hidden
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.div
            ref={sheet}
            role="dialog"
            aria-modal
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            initial={{ x: from }}
            animate={{ x: 0 }}
            exit={{ x: from }}
            transition={{ duration: 0.5, ease: EASE }}
            className={cx(
              "absolute inset-y-0 end-0 w-full sm:inset-y-3 sm:end-3",
              size === "wide" ? "max-w-[980px] sm:w-[calc(100%-24px)]" : "max-w-[460px]",
            )}
          >
            <NotchCard
              radius={32}
              notch={{ corner: "tr", width: 64, height: 64, radius: 18, inner: 36 }}
              className="flex h-full flex-col bg-background"
            >
              <div className="flex items-start gap-6 px-6 pt-6 pe-20 sm:px-8 sm:pt-8 sm:pe-24">
                <div className="min-w-0 flex-1">
                  <h2
                    id={titleId}
                    className={cx(
                      "font-display font-medium",
                      size === "wide"
                        ? "text-[clamp(28px,3vw,36px)] leading-[1.05] tracking-[-0.03em]"
                        : "text-[26px] tracking-[-0.02em]",
                    )}
                  >
                    {title}
                  </h2>
                  {description && (
                    <p id={descriptionId} className="mt-1.5 text-[14px] text-muted-foreground">
                      {description}
                    </p>
                  )}
                </div>
                {art && (
                  <div aria-hidden className="hidden shrink-0 lg:block">
                    {art}
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col overflow-y-auto px-6 pt-6 sm:px-8">
                {children}
              </div>
            </NotchCard>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="group absolute end-0 top-0 grid size-14 place-items-center rounded-full bg-forest text-[#f8f4ec] transition-[scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95 dark:bg-sun dark:text-[#14342a]"
            >
              <svg
                viewBox="0 0 16 16"
                aria-hidden
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90"
              >
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
