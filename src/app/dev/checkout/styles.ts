const BUTTON =
  "inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-[15px] font-medium transition-[background-color,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

export const PRIMARY_BUTTON = `${BUTTON} bg-forest text-[#f8f4ec] hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85`;

export const SECONDARY_BUTTON = `${BUTTON} border border-foreground/15 bg-background hover:bg-muted`;
