import { useMessages } from "../../i18n/client";
import { useColorMode } from "./store";

const MOON = (
  <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
);

const SUN = (
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </>
);

export function ColorModeSwitch() {
  const { mode, setColorMode } = useColorMode();
  const { common } = useMessages();
  const dark = mode === "dark";
  return (
    <button
      type="button"
      onClick={() => setColorMode(dark ? "light" : "dark")}
      aria-label={dark ? common.toLight : common.toDark}
      className="fixed end-5 bottom-5 z-40 grid size-11 place-items-center rounded-full bg-glass text-foreground backdrop-blur-xl transition-[scale,background-color] duration-300 hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95 sm:end-6 sm:bottom-6"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[18px]"
      >
        {dark ? SUN : MOON}
      </svg>
    </button>
  );
}
