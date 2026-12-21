import type { StoryLength } from "../../billing/index";

// Illustration Styles and Tones will be admin-managed lists; until the admin panel exists they
// are these code constants.
export const ILLUSTRATION_STYLES = ["watercolor", "cartoon", "storybook", "paper-cut"] as const;
export type IllustrationStyle = (typeof ILLUSTRATION_STYLES)[number];

export const TONES = ["adventure", "funny", "bedtime", "learning"] as const;
export type Tone = (typeof TONES)[number];

export const READING_LEVELS = ["3-5", "6-8", "9-12"] as const;
export type ReadingLevel = (typeof READING_LEVELS)[number];

export const STORY_LANGUAGES = ["fr", "en", "ar"] as const;
export type StoryLanguage = (typeof STORY_LANGUAGES)[number];

export const PAGE_COUNTS: Record<StoryLength, number> = { short: 8, medium: 12, long: 16 };

/** The AI provider a child's photo is sent to, named in the transfer-abroad consent. */
export const PHOTO_PROVIDER = { name: "OpenAI (through OpenRouter)", country: "United States" };

/** At most this many Stories of one Account are queued or generating at once (abuse limit). */
export const MAX_IN_PROGRESS = 2;

/** Each AI call is tried this many times before the Story fails. */
export const MAX_ATTEMPTS = 3;

/** Uploaded photos above this size are refused. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const MAX_PROMPT = 1000;

/** The age in whole years on a given day. */
export function ageOn(birthDate: string, day: Date): number {
  const born = new Date(`${birthDate}T00:00:00Z`);
  let age = day.getUTCFullYear() - born.getUTCFullYear();
  const beforeBirthday =
    day.getUTCMonth() < born.getUTCMonth() ||
    (day.getUTCMonth() === born.getUTCMonth() && day.getUTCDate() < born.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

/** The reading level that fits the youngest starring child. */
export function readingLevelFor(youngestAge: number): ReadingLevel {
  if (youngestAge <= 5) return "3-5";
  if (youngestAge <= 8) return "6-8";
  return "9-12";
}

export function cleanPrompt(prompt: string): string | null {
  const cleaned = prompt.trim();
  return cleaned && cleaned.length <= MAX_PROMPT ? cleaned : null;
}

export const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value);
