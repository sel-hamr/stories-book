import { asc, inArray } from "drizzle-orm";
import { type CatalogueKind, createCatalogue } from "../../catalogue/index";
import { story } from "../../db/schema";
import { type CastMember, createEnqueue, type Queued } from "./enqueue";
import { createGeneration } from "./generation";
import { createLibrary } from "./library";
import {
  ageOn,
  cleanRemixText,
  cleanSecondaryCharacters,
  isOneOf,
  READING_LEVELS,
  STORY_LANGUAGES,
} from "./options";
import type {
  CatalogueChoice,
  CreateStoryResult,
  Stories,
  StoriesDependencies,
  StoryInput,
} from "./types";
import { cleanStart, invalid, newCast, pickReadingLevel } from "./validate";

/** What both a new Story and a next Chapter settle before queuing. */
interface Draft {
  accountId: string;
  after?: Queued["after"];
  remix?: Queued["remix"];
  start: Pick<Queued["fields"], "mode" | "theme" | "prompt">;
  cast: CastMember[];
  length: StoryInput["length"];
  readingLevel?: StoryInput["readingLevel"];
  /** Already validated against the lists. */
  illustrationStyle: string;
  tone: string;
  language: StoryInput["language"];
  secondaryCharacters?: string[];
  inheritedSecondaryCharacters?: string[];
}

export function createStories(deps: StoriesDependencies): Stories {
  const { db, clock, billing, children } = deps;
  const generation = createGeneration(deps);
  const { enqueue, quote } = createEnqueue(deps);
  const library = createLibrary(deps);
  const catalogue = createCatalogue({ db });

  const styleAndLanguageOk = async (input: Pick<StoryInput, "illustrationStyle" | "language">) =>
    typeof input.illustrationStyle === "string" &&
    (await catalogue.isActive("style", input.illustrationStyle)) &&
    isOneOf(STORY_LANGUAGES, input.language);

  /** Only a Chapter can find its Series moved on. */
  const newSeries = (queued: CreateStoryResult | { kind: "not-continuable" }) => {
    if (queued.kind === "not-continuable") throw new Error("A new Series can't be continued");
    return queued;
  };

  const offered = async (kind: CatalogueKind): Promise<CatalogueChoice[]> =>
    (await catalogue.list(kind)).map(({ id, labels }) => ({ id, labels }));

  /** The Plan checks, the cleaned extras and the queue, shared by `create` and `continue`. */
  async function queue(draft: Draft): Promise<CreateStoryResult | { kind: "not-continuable" }> {
    const { storyLengths, hd } = await billing.entitlements(draft.accountId);
    if (!storyLengths.includes(draft.length)) return invalid("length");
    const secondaryCharacters = cleanSecondaryCharacters(
      draft.secondaryCharacters,
      draft.inheritedSecondaryCharacters,
    );
    if (!secondaryCharacters) return invalid("secondary-characters");
    const readingLevel = pickReadingLevel(draft.readingLevel, draft.cast);
    if (!readingLevel) return invalid("options");
    return enqueue({
      accountId: draft.accountId,
      after: draft.after,
      remix: draft.remix,
      length: draft.length,
      cast: draft.cast,
      fields: {
        ...draft.start,
        readingLevel,
        illustrationStyle: draft.illustrationStyle,
        tone: draft.tone,
        language: draft.language,
        secondaryCharacters,
        hd,
      },
    });
  }

  return {
    quote,

    async choices(accountId) {
      const [{ storyLengths, hd }, balance, profiles, themes, styles, tones] = await Promise.all([
        billing.entitlements(accountId),
        billing.balance(accountId),
        children.list(accountId),
        offered("theme"),
        offered("style"),
        offered("tone"),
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
      return { starrable, lengths, balance, hd, themes, styles, tones };
    },

    async create(accountId, input) {
      const start = await cleanStart(catalogue, input.start);
      if (!start) return invalid("prompt");
      if (input.childIds.length === 0) return invalid("children");
      const cast = await newCast(children, accountId, input, clock.now());
      if ("kind" in cast) return cast;
      const optionsOk =
        typeof input.tone === "string" &&
        (await catalogue.isActive("tone", input.tone)) &&
        (await styleAndLanguageOk(input));
      if (!optionsOk) return invalid("options");
      return newSeries(await queue({ ...input, accountId, start, cast }));
    },

    async remix(accountId, input, source) {
      const text = cleanRemixText(source.text);
      if (!text) return invalid("prompt");
      if (input.childIds.length === 0) return invalid("children");
      const cast = await newCast(children, accountId, input, clock.now());
      if ("kind" in cast) return cast;
      if (!(await styleAndLanguageOk(input))) return invalid("options");
      // The Public Story's Tone stays, retired or not: the AI keeps its words anyway.
      if (!isOneOf(READING_LEVELS, source.readingLevel)) return invalid("options");
      return newSeries(
        await queue({
          accountId,
          remix: { of: source.seriesId, origin: source.originSeriesId },
          // The Theme is kept for the library's filters; own text ignores it when writing.
          start: { mode: "own-text", theme: source.theme, prompt: text },
          cast,
          length: input.length,
          readingLevel: source.readingLevel,
          illustrationStyle: input.illustrationStyle,
          tone: source.tone,
          language: input.language,
          secondaryCharacters: source.secondaryCharacters,
        }),
      );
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
      const start = await cleanStart(catalogue, { mode: "prompt", prompt: input.prompt });
      if (!start) return invalid("prompt");
      const inherited = await library.castOf(previous.id);
      const inheritedIds = inherited.map((child) => child.childProfileId);
      const addIds = [...new Set(input.addChildIds ?? [])];
      if (addIds.some((id) => inheritedIds.includes(id))) return invalid("children");
      // The whole cast stars in a new Story: every profile still exists and isn't read-only.
      const ids = inheritedIds.filter((id): id is string => id !== null);
      if (ids.length < inheritedIds.length || !(await children.canStar(accountId, ids))) {
        return invalid("children");
      }
      const today = clock.now();
      const added = await newCast(
        children,
        accountId,
        { childIds: addIds, photos: input.photos, transferConsent: input.transferConsent },
        today,
      );
      if ("kind" in added) return added;
      // Inherited children keep their name and Avatar; age and preferences follow the profile.
      const profiles = await children.list(accountId);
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
      return queue({
        accountId,
        after: { seriesId: previous.seriesId, chapter: previous.chapter },
        start,
        cast,
        length: input.length,
        readingLevel: input.readingLevel,
        illustrationStyle: previous.illustrationStyle,
        tone: previous.tone,
        language: previous.language,
        secondaryCharacters: input.secondaryCharacters,
        inheritedSecondaryCharacters: previous.secondaryCharacters,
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
