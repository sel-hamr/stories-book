// Checks on what a Parent submits, shared by a new Story and a next Chapter.
import type { Catalogue } from "../../catalogue/index";
import type { Children } from "../../children/index";
import type { CastMember } from "./enqueue";
import { imageTypeOf } from "./files";
import {
  ageOn,
  cleanOwnText,
  cleanPrompt,
  isOneOf,
  MAX_PHOTO_BYTES,
  READING_LEVELS,
  type ReadingLevel,
  readingLevelFor,
} from "./options";
import type { InvalidField, StoryStart } from "./types";

export type Invalid = { kind: "invalid"; field: InvalidField };

export const invalid = (field: InvalidField): Invalid => ({ kind: "invalid", field });

/** The story material as stored: mode, Theme id and the prompt or own text. */
export async function cleanStart(
  catalogue: Catalogue,
  start: StoryStart | undefined,
): Promise<{ mode: StoryStart["mode"]; theme: string | null; prompt: string } | null> {
  if (start?.mode === "theme") {
    const offered =
      typeof start.theme === "string" && (await catalogue.isActive("theme", start.theme));
    return offered ? { mode: "theme", theme: start.theme, prompt: "" } : null;
  }
  if (start?.mode === "prompt") {
    const prompt = cleanPrompt(start.prompt);
    return prompt ? { mode: "prompt", theme: null, prompt } : null;
  }
  if (start?.mode === "own-text") {
    const text = cleanOwnText(start.text);
    return text ? { mode: "own-text", theme: null, prompt: text } : null;
  }
  return null;
}

const photoOk = (photo: Uint8Array | undefined): photo is Uint8Array =>
  photo instanceof Uint8Array && photo.byteLength <= MAX_PHOTO_BYTES && imageTypeOf(photo) !== null;

/** Children joining a cast, each with a photo, and the consent to send those photos abroad. */
export interface Newcomers {
  childIds: string[];
  photos?: Record<string, Uint8Array>;
  transferConsent?: boolean;
}

/**
 * The newcomers as cast members, each with a valid photo and the transfer consent. They must be
 * the Account's and starrable. None is fine for a Chapter; the caller checks a new Story has one.
 */
export async function newCast(
  children: Children,
  accountId: string,
  { childIds, photos, transferConsent }: Newcomers,
  today: Date,
): Promise<CastMember[] | Invalid> {
  const ids = [...new Set(childIds)];
  if (ids.length === 0) return [];
  if (!(await children.canStar(accountId, ids))) return invalid("children");
  const chosen = ids.map((id) => photos?.[id]);
  if (!chosen.every(photoOk)) return invalid("photos");
  if (transferConsent !== true) return invalid("consent");
  const profiles = await children.list(accountId);
  return ids.map((id, index) => {
    const profile = profiles.find((child) => child.id === id);
    if (!profile) throw new Error(`Child Profile ${id} vanished`);
    return {
      childProfileId: id,
      firstName: profile.firstName,
      age: ageOn(profile.birthDate, today),
      preferences: profile.preferences,
      photo: chosen[index] as Uint8Array,
    };
  });
}

/** The chosen reading level, or the one fitting the youngest of the cast; null when unknown. */
export function pickReadingLevel(
  chosen: ReadingLevel | undefined,
  cast: { age: number }[],
): ReadingLevel | null {
  if (chosen === undefined) return readingLevelFor(Math.min(...cast.map((child) => child.age)));
  return isOneOf(READING_LEVELS, chosen) ? chosen : null;
}
