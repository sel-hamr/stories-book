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

/**
 * Themes: ready-made premises a Parent picks instead of writing a prompt. Each is story material
 * for the text model, in English whatever the Story's Language.
 */
export const THEMES = {
  space:
    "A trip to the stars: the children fly a little rocket, visit a friendly planet and help a lost star find its place in the sky.",
  ocean:
    "Under the sea: the children explore a coral reef, befriend the creatures living there and help keep their home clean.",
  forest:
    "A walk in an enchanted forest where the trees whisper, the animals talk and a gentle mystery waits to be solved.",
  dinosaurs:
    "A visit to the land of friendly dinosaurs, where the children help a baby dinosaur find its family.",
  pirates:
    "A kind pirate crew sails to a treasure island; the treasure turns out to be something to share.",
  "magic-school":
    "The first day at a school of magic, where spells go funnily wrong and friendship is the best magic of all.",
} as const;
export type Theme = keyof typeof THEMES;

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

/** The Parent's own text, which the AI paginates. */
const MAX_OWN_TEXT = 8000;

/** A Story has at most this many Secondary Characters, Chapters included. */
export const MAX_SECONDARY_CHARACTERS = 3;

const MAX_SECONDARY_CHARACTER = 200;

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

function cleanText(text: unknown, max: number): string | null {
  if (typeof text !== "string") return null;
  const cleaned = text.trim();
  return cleaned && cleaned.length <= max ? cleaned : null;
}

export const cleanPrompt = (prompt: unknown) => cleanText(prompt, MAX_PROMPT);
export const cleanOwnText = (text: unknown) => cleanText(text, MAX_OWN_TEXT);

/** Trimmed Secondary Characters, blanks dropped; null when one is too long or there are too many. */
export function cleanSecondaryCharacters(
  characters: readonly string[] | undefined,
  inherited: readonly string[] = [],
): string[] | null {
  const added = (characters ?? []).map((character) => character.trim()).filter(Boolean);
  if (added.some((character) => character.length > MAX_SECONDARY_CHARACTER)) return null;
  const all = [...inherited, ...added];
  return all.length <= MAX_SECONDARY_CHARACTERS ? all : null;
}

export const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value);
