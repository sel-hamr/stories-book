/** Width of the Account pages' form column, title included. */
export const AUTH_COLUMN = "max-w-[440px]";

/** Type of every Account page title; each frame adds its own size. */
export const TITLE_TYPE =
  "font-display leading-[1.02] font-medium tracking-[-0.035em] text-balance";

/**
 * The Account pages' title. Its largest size keeps "Create your Account." on one line in the
 * column: at 56px it needed 493px of the 440px and wrapped.
 */
export const AUTH_TITLE = `${TITLE_TYPE} text-[clamp(36px,4.4vw,48px)]`;
