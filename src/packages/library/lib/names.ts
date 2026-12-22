// Pseudonyms: plain text substitution, no AI. A name matches as a whole word, ignoring case,
// Arabic vowel marks and tatweel, and keeps an Arabic one-letter prefix (و ف ب ك ل).
import type { PublicName } from "../../db/schema";
import type { StoryLanguage } from "../../stories/index";

export const MAX_PSEUDONYM = 30;
export const MAX_SPELLINGS = 5;

/** Arabic vowel marks (harakat, shadda, sukun, dagger alif) and tatweel. */
const MARKS = "[\\u064B-\\u065F\\u0670\\u0640]*";
const ARABIC_PREFIX = "[وفبكل]";
const LETTER = "[\\p{L}\\p{M}\\p{N}]";

/** Suggested Pseudonyms, in the Story's language. A child gets the first not already taken. */
const SUGGESTIONS: Record<StoryLanguage, readonly string[]> = {
  en: ["Robin", "Sky", "Jamie", "Alex", "Charlie", "Sam", "Riley", "Jesse"],
  fr: ["Lou", "Noa", "Sacha", "Camille", "Eden", "Maé", "Lio", "Andréa"],
  ar: ["نور", "سما", "ريم", "جود", "لين", "تيم", "زين", "هيا"],
};

const strip = (text: string) => text.replace(new RegExp(MARKS.slice(0, -1), "gu"), "");
const same = (a: string, b: string) =>
  strip(a).toLocaleLowerCase() === strip(b).toLocaleLowerCase();

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** A pattern for one spelling: each character may be followed by vowel marks or tatweel. */
function spellingPattern(spelling: string): string {
  return [...strip(spelling)].map((char) => `${escape(char)}${MARKS}`).join("");
}

/** One recasting rule: every listed spelling becomes `to`. */
export interface Recast {
  from: string[];
  to: string;
}

/**
 * Replaces each rule's spellings by its target in the text, as whole words. Longer spellings win,
 * and a replacement is never matched again by a later rule.
 */
export function recast(text: string, rules: readonly Recast[]): string {
  const spellings = rules
    .flatMap((rule, index) => rule.from.map((from) => ({ from: from.trim(), index })))
    .filter((entry) => strip(entry.from).length > 0)
    .sort((a, b) => strip(b.from).length - strip(a.from).length);
  if (spellings.length === 0) return text;
  const pattern = new RegExp(
    `(?<!${LETTER})(${ARABIC_PREFIX}?)(${spellings.map((s) => `(${spellingPattern(s.from)})`).join("|")})(?!${LETTER})`,
    "giu",
  );
  return text.replace(pattern, (match, prefix: string, _name, ...groups: unknown[]) => {
    const at = groups.findIndex((group, index) => index < spellings.length && group !== undefined);
    const entry = spellings[at];
    const target = entry ? rules[entry.index]?.to : undefined;
    // A prefix letter may begin another word (كريم holds ريم): replacing too much is the safe side.
    return target === undefined ? match : `${prefix}${target}`;
  });
}

/** What the reader sees in place of each child: the Pseudonym, or the real name left as is. */
export function displayRules(names: readonly PublicName[]): Recast[] {
  return names
    .filter((name) => name.shownAs === "pseudonym")
    .map((name) => ({ from: [name.name, ...name.spellings], to: name.pseudonym }));
}

/** The name a child is shown by in a Public Story. */
export const shownName = (name: PublicName) =>
  name.shownAs === "pseudonym" ? name.pseudonym : name.name;

/** A Pseudonym for each name, in the Story's language, none equal to a name of the cast. */
export function suggestPseudonyms(names: readonly string[], language: StoryLanguage): string[] {
  const free = SUGGESTIONS[language].filter((option) => !names.some((name) => same(name, option)));
  return names.map((_, index) => free[index % free.length] ?? `${index + 1}`);
}

/** A trimmed Pseudonym or spelling: letters, spaces, apostrophes and hyphens only. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (!cleaned || cleaned.length > MAX_PSEUDONYM) return null;
  return /^[\p{L}\p{M}][\p{L}\p{M} '’-]*$/u.test(cleaned) ? cleaned : null;
}

/** Whether two names read the same once case and vowel marks are ignored. */
export const sameName = same;
