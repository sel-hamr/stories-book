import { cx } from "../../ui/index";

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

export const INPUT =
  "mt-2 block h-12 w-full rounded-2xl border border-foreground/15 bg-background px-4 text-[16px] outline-none focus:border-ring";

export const PRIMARY = cx(
  "inline-flex h-12 items-center justify-center rounded-full bg-forest px-6 text-[15px] font-medium whitespace-nowrap text-[#f8f4ec] transition-colors duration-300 hover:bg-forest/85 disabled:opacity-60 dark:bg-sun dark:text-[#14342a]",
  FOCUS,
);

export const SECONDARY = cx(
  "inline-flex h-10 items-center rounded-full border border-foreground/15 px-5 text-sm font-semibold transition-colors duration-300 hover:bg-muted",
  FOCUS,
);

export const ROW = "flex justify-between gap-4 border-b border-foreground/10 py-3 text-[15px]";
