"use client";

import { type RefObject, useEffect, useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * What every modal layer does while open: lock the page scroll, close on Escape, move focus to
 * the first field in `panel` and give it back to the opener on close. Answers whether the
 * browser is ready to render the portal (false on the server and while hydrating).
 */
export function useOverlay(
  open: boolean,
  onClose: () => void,
  panel: RefObject<HTMLElement | null>,
): boolean {
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() =>
      panel.current?.querySelector<HTMLElement>("input:not(.sr-only), textarea, select")?.focus(),
    );
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open, onClose, panel]);
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
