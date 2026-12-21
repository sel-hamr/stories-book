import { asc, eq, inArray } from "drizzle-orm";
import { story, storyChild } from "../../db/schema";
import { createEnqueue } from "./enqueue";
import { createGeneration } from "./generation";
import { createLibrary } from "./library";
import {
  ageOn,
  cleanSecondaryCharacters,
  ILLUSTRATION_STYLES,
  isOneOf,
  STORY_LANGUAGES,
  TONES,
} from "./options";
import type { Stories, StoriesDependencies } from "./types";
import { checkLength, cleanStart, invalid, newCast, readingLevelOf } from "./validate";

export function createStories(deps: StoriesDependencies): Stories {
  const { db, clock, billing, children } = deps;
  const generation = createGeneration(deps);
  const { enqueue, quote } = createEnqueue(deps);
  const library = createLibrary(deps);

  return {
    quote,

    async choices(accountId) {
      const [{ storyLengths, hd }, balance, profiles] = await Promise.all([
        billing.entitlements(accountId),
        billing.balance(accountId),
        children.list(accountId),
      ]);
      const lengths = await Promise.all(
        storyLengths.map(async (length) => ({
          length,
          cost: await billing.costOf([`story-${length}`]),
        })),
      );
      const starrable = profiles
        .filter((child) => !child.readOnly)
        .map((child) => ({ id: child.id, firstName: child.firstName }));
      return { starrable, lengths, balance, hd };
    },

    async create(accountId, input) {
      const start = cleanStart(input.start);
      if (!start) return invalid("prompt");
      const cast = await newCast(
        children,
        accountId,
        input.childIds,
        input.photos,
        input.transferConsent,
        clock.now(),
      );
      if ("kind" in cast) return cast;
      const { storyLengths, hd } = await billing.entitlements(accountId);
      if (!checkLength(storyLengths, input.length)) return invalid("length");
      const secondaryCharacters = cleanSecondaryCharacters(input.secondaryCharacters);
      if (!secondaryCharacters) return invalid("secondary-characters");
      const readingLevel = readingLevelOf(input.readingLevel, cast);
      const optionsOk =
        readingLevel !== null &&
        isOneOf(ILLUSTRATION_STYLES, input.illustrationStyle) &&
        isOneOf(TONES, input.tone) &&
        isOneOf(STORY_LANGUAGES, input.language);
      if (!optionsOk) return invalid("options");
      return enqueue({
        accountId,
        length: input.length,
        cast,
        fields: {
          ...start,
          readingLevel,
          illustrationStyle: input.illustrationStyle,
          tone: input.tone,
          language: input.language,
          secondaryCharacters,
          hd,
        },
      });
    },

    async continue(accountId, storyId, input) {
      const previous = await library.own(accountId, storyId);
      if (!previous) return { kind: "not-found" };
      if (!(await library.isContinuable(previous))) return { kind: "not-continuable" };
      const changed =
        (input.illustrationStyle !== undefined &&
          input.illustrationStyle !== previous.illustrationStyle) ||
        (input.language !== undefined && input.language !== previous.language);
      if (changed) return invalid("options");
      const start = cleanStart({ mode: "prompt", prompt: input.prompt });
      if (!start) return invalid("prompt");
      const inherited = await db
        .select()
        .from(storyChild)
        .where(eq(storyChild.storyId, previous.id))
        .orderBy(asc(storyChild.position));
      const addIds = [...new Set(input.addChildIds ?? [])];
      const already = new Set(inherited.map((child) => child.childProfileId));
      if (addIds.some((id) => already.has(id))) return invalid("children");
      const added = await newCast(
        children,
        accountId,
        addIds,
        input.photos,
        input.transferConsent,
        clock.now(),
        true,
      );
      if ("kind" in added) return added;
      const { storyLengths, hd } = await billing.entitlements(accountId);
      if (!checkLength(storyLengths, input.length)) return invalid("length");
      const secondaryCharacters = cleanSecondaryCharacters(
        input.secondaryCharacters,
        previous.secondaryCharacters,
      );
      if (!secondaryCharacters) return invalid("secondary-characters");
      // The inherited children keep their name and Avatar; age and preferences follow the profile.
      const profiles = await children.list(accountId);
      const today = clock.now();
      const cast = [
        ...inherited.map((child) => {
          const profile = profiles.find((p) => p.id === child.childProfileId);
          return {
            childProfileId: child.childProfileId,
            firstName: child.firstName,
            age: profile ? ageOn(profile.birthDate, today) : child.age,
            preferences: profile?.preferences ?? child.preferences,
            avatarKey: child.avatarKey,
          };
        }),
        ...added,
      ];
      const readingLevel = readingLevelOf(input.readingLevel, cast);
      if (!readingLevel) return invalid("options");
      return enqueue({
        accountId,
        seriesId: previous.seriesId,
        length: input.length,
        cast,
        fields: {
          ...start,
          readingLevel,
          illustrationStyle: previous.illustrationStyle,
          tone: previous.tone,
          language: previous.language,
          secondaryCharacters,
          hd,
        },
      });
    },

    generate: (storyId) => generation.run(storyId),

    async unfinished() {
      const rows = await db
        .select({ id: story.id })
        .from(story)
        .where(inArray(story.status, ["queued", "generating"]))
        .orderBy(asc(story.createdAt));
      return rows.map((row) => row.id);
    },

    list: library.list,
    library: library.library,
    get: library.get,
    pageImage: library.pageImage,
    remove: library.remove,
  };
}
