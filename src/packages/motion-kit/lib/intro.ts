import { useSyncExternalStore } from "react";

// The page's entrance waits for the hero image to be ready, so text and image resolve together.
let started = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Start the entrance. Only the first call counts. */
export function startIntro() {
  if (started) return;
  started = true;
  for (const listener of listeners) listener();
}

export function useIntroStarted() {
  return useSyncExternalStore(
    subscribe,
    () => started,
    () => false,
  );
}
