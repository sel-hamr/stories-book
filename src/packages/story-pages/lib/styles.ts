import { cx } from "../../ui/index";

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/** A form control on a tinted fill, for fields that sit under their own label row. */
export const FIELD =
  "block w-full rounded-2xl border border-transparent bg-muted px-4 text-[16px] text-foreground transition-[border-color,background-color,box-shadow] duration-300 outline-none placeholder:text-muted-foreground hover:border-foreground/15 focus:border-ring focus:bg-background focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)]";

/** A full-height outlined button, next to PRIMARY. */
export const GHOST = cx(
  "inline-flex h-12 items-center justify-center rounded-full border border-foreground/15 bg-background px-6 text-[15px] font-medium whitespace-nowrap transition-[background-color,scale] duration-300 hover:bg-muted active:scale-[0.98]",
  FOCUS,
);

export const PRIMARY = cx(
  "inline-flex h-12 items-center justify-center rounded-full bg-forest px-6 text-[15px] font-medium whitespace-nowrap text-[#f8f4ec] transition-[background-color,scale,opacity] duration-300 hover:bg-forest/85 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
  FOCUS,
);

export const SECONDARY = cx(
  "inline-flex h-10 items-center rounded-full border border-foreground/15 px-5 text-sm font-semibold transition-colors duration-300 hover:bg-muted",
  FOCUS,
);
