"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

interface ToastProps {
  /** The toast shows while there is a message; null hides it. */
  message: { text: string; href?: string; linkLabel?: string } | null;
  onDone: () => void;
}

/** A short confirmation at the bottom of the screen that leaves by itself after a few seconds. */
export function Toast({ message, onDone }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDone, 5000);
    return () => window.clearTimeout(timer);
  }, [message, onDone]);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4 sm:bottom-6"
    >
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 16, filter: "blur(6px)" }}
            transition={{ duration: 0.4, ease: EASE }}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-foreground/10 bg-background py-2 ps-2 pe-5 text-[14px] text-foreground shadow-[0_20px_50px_-24px_rgb(20_52_42/0.45)]"
          >
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-full bg-leaf/20 text-[13px] text-forest dark:text-leaf"
            >
              ✓
            </span>
            {message.text}
            {message.href && (
              <a
                href={message.href}
                target="_blank"
                rel="noreferrer"
                className="font-medium underline underline-offset-4"
              >
                {message.linkLabel}
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
