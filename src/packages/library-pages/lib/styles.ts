import { cx } from "../../ui/index";

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

export const FIELD =
  "block h-11 w-full rounded-2xl border border-transparent bg-muted px-4 text-[15px] text-foreground outline-none transition-[border-color,background-color] duration-300 placeholder:text-muted-foreground hover:border-foreground/15 focus:border-ring focus:bg-background";

export const PRIMARY = cx(
  "inline-flex h-12 items-center justify-center rounded-full bg-forest px-6 text-[15px] font-medium whitespace-nowrap text-[#f8f4ec] transition-[background-color,scale,opacity] duration-300 hover:bg-forest/85 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
  FOCUS,
);

export const GHOST = cx(
  "inline-flex h-12 items-center justify-center rounded-full border border-foreground/15 bg-background px-6 text-[15px] font-medium whitespace-nowrap transition-[background-color,scale] duration-300 hover:bg-muted active:scale-[0.98]",
  FOCUS,
);

export const GHOST_SMALL = cx(
  "inline-flex h-10 items-center rounded-full border border-foreground/15 px-5 text-sm font-semibold whitespace-nowrap transition-colors duration-300 hover:bg-muted",
  FOCUS,
);
