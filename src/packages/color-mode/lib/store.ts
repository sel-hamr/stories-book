import { useSyncExternalStore } from "react";

export type ColorMode = "light" | "dark";

// The root layout's pre-paint script reads the same key before first paint, so the page never flashes.
const STORAGE_KEY = "color-mode";

const listeners = new Set<() => void>();
let chosen: ColorMode | null = null; // survives blocked storage for this visit
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function readStored(): ColorMode | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function resolve(): ColorMode {
  return readStored() ?? chosen ?? (systemDark().matches ? "dark" : "light");
}

/** Switch the page without every colour transition running at once. */
function withoutTransitions(change: () => void) {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(style);
  change();
  void window.getComputedStyle(document.body).color; // flush styles before restoring
  setTimeout(() => style.remove(), 1);
}

function apply() {
  const mode = resolve();
  const root = document.documentElement;
  if (!root.classList.contains(mode)) {
    withoutTransitions(() => {
      root.classList.remove("light", "dark");
      root.classList.add(mode);
      root.style.colorScheme = mode;
    });
  }
  for (const listener of listeners) listener();
}

function setColorMode(mode: ColorMode) {
  chosen = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage can be blocked; `chosen` still applies until the next load.
  }
  apply();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    systemDark().addEventListener("change", apply);
    window.addEventListener("storage", apply);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      systemDark().removeEventListener("change", apply);
      window.removeEventListener("storage", apply);
    }
  };
}

// The server cannot know the visitor's mode; the client re-renders with the real one after hydration.
const serverMode = (): ColorMode => "light";

export function useColorMode() {
  const mode = useSyncExternalStore(subscribe, resolve, serverMode);
  return { mode, setColorMode };
}
