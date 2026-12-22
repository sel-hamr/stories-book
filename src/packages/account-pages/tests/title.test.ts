import { describe, expect, it } from "vitest";
import { getMessages, LOCALES } from "../../i18n/index";
import { AUTH_COLUMN, AUTH_TITLE } from "../title";

// Width of each sign-up title on one line, in em of its font, measured in Chrome with
// Fraunces (Latin) and IBM Plex Sans Arabic (Arabic) at the title's weight and tracking.
const SIGN_UP_TITLE_EM: Record<string, number> = {
  "Create your Account.": 8.808,
  "Créez votre Compte.": 8.506,
  "أنشئ حسابك.": 5.361,
};

function px(pattern: RegExp, classes: string): number {
  const match = classes.match(pattern);
  if (!match?.[1]) throw new Error(`no ${pattern} in "${classes}"`);
  return Number(match[1]);
}

describe("Account page title", () => {
  const largest = px(/text-\[clamp\([^,]+,[^,]+,(\d+)px\)\]/, AUTH_TITLE);
  const column = px(/max-w-\[(\d+)px\]/, AUTH_COLUMN);

  it.each(LOCALES)("keeps the %s sign-up title on one line at its largest size", (locale) => {
    const { title, accent } = getMessages(locale).auth.signUp;
    const em = SIGN_UP_TITLE_EM[`${title} ${accent}`];
    expect(em, `measure "${title} ${accent}" and add it above`).toBeDefined();
    expect((em ?? 0) * largest).toBeLessThanOrEqual(column);
  });
});
