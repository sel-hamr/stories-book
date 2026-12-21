import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import type { Ai } from "../../ai/index";
import type { Balance, Billing, StoryLength } from "../../billing/index";
import type { Children } from "../../children/index";
import type { Clock } from "../../clock/index";
import { createConsents } from "../../consents/index";
import type { Database } from "../../db/index";
import { story, storyChild, storyPage, storySeries } from "../../db/schema";
import type { Email } from "../../email/index";
import type { Storage } from "../../storage/index";
import { imageTypeOf, storageKeys } from "./files";
import { createGeneration } from "./generation";
import {
  ageOn,
  cleanPrompt,
  ILLUSTRATION_STYLES,
  isOneOf,
  MAX_IN_PROGRESS,
  MAX_PHOTO_BYTES,
  PAGE_COUNTS,
  PHOTO_PROVIDER,
  READING_LEVELS,
  type ReadingLevel,
  readingLevelFor,
  STORY_LANGUAGES,
  type StoryLanguage,
  TONES,
} from "./options";

export type StoryStatus = "queued" | "generating" | "ready" | "failed";

/** What a Parent fills in to create a Story from a prompt. */
export interface StoryInput {
  prompt: string;
  /** The starring Child Profiles, in the order they are named. */
  childIds: string[];
  /** One photo per starring child, by Child Profile id. Deleted once the Avatar is derived. */
  photos: Record<string, Uint8Array>;
  /** Express consent to send the photos to the named provider abroad. */
  transferConsent: boolean;
  length: StoryLength;
  /** Defaults from the youngest starring child's age. */
  readingLevel?: ReadingLevel;
  illustrationStyle: string;
  tone: string;
  language: StoryLanguage;
}

export type CreateStoryResult =
  | { kind: "created"; storyId: string; balance: Balance }
  | {
      kind: "invalid";
      field: "prompt" | "children" | "photos" | "consent" | "length" | "options";
    }
  | { kind: "too-many-in-progress"; limit: number }
  | { kind: "insufficient-credits"; cost: number; balance: Balance };

/** What a Story costs before confirming, and whether the Parent holds enough Credits. */
export interface Quote {
  cost: number;
  balance: Balance;
  enough: boolean;
}

/** What the "new Story" form offers this Parent now. */
export interface StoryChoices {
  /** Child Profiles that may star (not read-only), oldest first. */
  starrable: { id: string; firstName: string }[];
  /** The lengths the Plan allows, with what each costs. */
  lengths: { length: StoryLength; cost: number }[];
  balance: Balance;
}

export interface StoryPage {
  number: number;
  text: string;
  /** Whether the illustration is ready (read it with `pageImage`). */
  illustrated: boolean;
}

export interface StorySummary {
  id: string;
  title: string | null;
  status: StoryStatus;
  language: StoryLanguage;
  pageCount: number;
  starring: string[];
  createdAt: Date;
}

export interface StoryView extends StorySummary {
  prompt: string;
  readingLevel: ReadingLevel;
  length: StoryLength;
  illustrationStyle: string;
  tone: string;
  credits: number;
  /** What the generation cost in AI calls, in USD. */
  costUsd: number;
  /** Pages written so far, in order. Empty until the text is generated. */
  pages: StoryPage[];
}

export interface PageImage {
  type: string;
  bytes: Uint8Array;
}

export interface StoriesDependencies {
  db: Database;
  clock: Clock;
  billing: Billing;
  children: Children;
  ai: Ai;
  storage: Storage;
  email: Email;
  /** Public origin of the app, for links in emails. */
  appUrl: string;
}

export interface Stories {
  choices(accountId: string): Promise<StoryChoices>;
  quote(accountId: string, length: StoryLength): Promise<Quote>;
  /** Debits the Credits, records the transfer consents and queues the generation. */
  create(accountId: string, input: StoryInput): Promise<CreateStoryResult>;
  /**
   * Runs a queued Story's generation to the end: Avatars (photos deleted), text, one illustration
   * per page. Each AI call is retried; on final failure the Story fails and its Credits are refunded.
   * Calling it again resumes from what is already done; a finished Story is left alone.
   */
  generate(storyId: string): Promise<void>;
  /** Ids of Stories waiting for or stuck in generation, oldest first (for a sweep). */
  unfinished(): Promise<string[]>;
  list(accountId: string): Promise<StorySummary[]>;
  get(accountId: string, storyId: string): Promise<StoryView | null>;
  pageImage(accountId: string, storyId: string, page: number): Promise<PageImage | null>;
}

export function createStories(deps: StoriesDependencies): Stories {
  const { db, clock, billing, children, storage } = deps;
  const consents = createConsents({ db, clock });
  const generation = createGeneration(deps);

  async function quote(accountId: string, length: StoryLength): Promise<Quote> {
    const [cost, balance] = await Promise.all([
      billing.costOf([`story-${length}`]),
      billing.balance(accountId),
    ]);
    return { cost, balance, enough: balance.total >= cost };
  }

  async function validate(accountId: string, input: StoryInput) {
    const prompt = cleanPrompt(input.prompt);
    if (!prompt) return { kind: "invalid", field: "prompt" } as const;
    const ids = [...new Set(input.childIds)];
    if (!(await children.canStar(accountId, ids))) {
      return { kind: "invalid", field: "children" } as const;
    }
    const photos = ids.map((id) => input.photos[id]);
    const photosOk = photos.every(
      (photo) => photo && photo.byteLength <= MAX_PHOTO_BYTES && imageTypeOf(photo) !== null,
    );
    if (!photosOk) return { kind: "invalid", field: "photos" } as const;
    if (input.transferConsent !== true) return { kind: "invalid", field: "consent" } as const;
    const { storyLengths } = await billing.entitlements(accountId);
    if (!storyLengths.includes(input.length)) return { kind: "invalid", field: "length" } as const;
    const optionsOk =
      isOneOf(ILLUSTRATION_STYLES, input.illustrationStyle) &&
      isOneOf(TONES, input.tone) &&
      isOneOf(STORY_LANGUAGES, input.language) &&
      (input.readingLevel === undefined || isOneOf(READING_LEVELS, input.readingLevel));
    if (!optionsOk) return { kind: "invalid", field: "options" } as const;
    const profiles = await children.list(accountId);
    const today = clock.now();
    const starring = ids.map((id, position) => {
      const profile = profiles.find((child) => child.id === id);
      if (!profile) throw new Error(`Child Profile ${id} vanished`);
      return {
        position,
        childProfileId: id,
        firstName: profile.firstName,
        age: ageOn(profile.birthDate, today),
        preferences: profile.preferences,
        photo: photos[position] as Uint8Array,
      };
    });
    const youngest = Math.min(...starring.map((child) => child.age));
    return {
      kind: "valid",
      prompt,
      starring,
      readingLevel: input.readingLevel ?? readingLevelFor(youngest),
    } as const;
  }

  async function inProgress(accountId: string, tx: Pick<Database, "select"> = db): Promise<number> {
    const [row] = await tx
      .select({ total: count() })
      .from(story)
      .where(and(eq(story.accountId, accountId), inArray(story.status, ["queued", "generating"])));
    return row?.total ?? 0;
  }

  async function starringOf(storyIds: string[]): Promise<Map<string, string[]>> {
    const names = new Map<string, string[]>();
    if (storyIds.length === 0) return names;
    const rows = await db
      .select({ storyId: storyChild.storyId, firstName: storyChild.firstName })
      .from(storyChild)
      .where(inArray(storyChild.storyId, storyIds))
      .orderBy(asc(storyChild.position));
    for (const row of rows)
      names.set(row.storyId, [...(names.get(row.storyId) ?? []), row.firstName]);
    return names;
  }

  function summaryOf(row: typeof story.$inferSelect, starring: string[]): StorySummary {
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      language: row.language,
      pageCount: PAGE_COUNTS[row.length],
      starring,
      createdAt: row.createdAt,
    };
  }

  return {
    quote,

    async choices(accountId) {
      const [{ storyLengths }, balance, profiles] = await Promise.all([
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
      return { starrable, lengths, balance };
    },

    async create(accountId, input) {
      const valid = await validate(accountId, input);
      if (valid.kind === "invalid") return valid;
      if ((await inProgress(accountId)) >= MAX_IN_PROGRESS) {
        return { kind: "too-many-in-progress", limit: MAX_IN_PROGRESS };
      }
      const { cost } = await quote(accountId, input.length);
      const storyId = crypto.randomUUID();
      const spent = await billing.spend(accountId, cost, `story:${storyId}`);
      if (spent.kind === "insufficient") {
        return { kind: "insufficient-credits", cost, balance: spent.balance };
      }
      const now = clock.now();
      const seriesId = crypto.randomUUID();
      const photoKeys = valid.starring.map((child) => storageKeys.photo(storyId, child.position));
      const undo = async (reason: string) => {
        await db.delete(storySeries).where(eq(storySeries.id, seriesId));
        await Promise.all(photoKeys.map((key) => storage.delete(key)));
        await billing.refund(spent.spendId, `story:${storyId}:${reason}`);
      };
      try {
        await Promise.all(
          valid.starring.map((child, index) =>
            storage.put(photoKeys[index] as string, child.photo),
          ),
        );
        const inserted = await db.transaction(async (tx) => {
          // One create at a time per Account, so two tabs can't both slip under the limit.
          await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`stories:${accountId}`}))`);
          if ((await inProgress(accountId, tx)) >= MAX_IN_PROGRESS) return false;
          await tx.insert(storySeries).values({ id: seriesId, accountId, createdAt: now });
          await tx.insert(story).values({
            id: storyId,
            accountId,
            seriesId,
            chapter: 1,
            mode: "prompt",
            prompt: valid.prompt,
            length: input.length,
            readingLevel: valid.readingLevel,
            illustrationStyle: input.illustrationStyle,
            tone: input.tone,
            language: input.language,
            status: "queued",
            credits: cost,
            spendId: spent.spendId,
            createdAt: now,
          });
          await tx.insert(storyChild).values(
            valid.starring.map(({ photo: _photo, ...child }, index) => ({
              ...child,
              storyId,
              photoKey: photoKeys[index] as string,
            })),
          );
          return true;
        });
        if (!inserted) {
          await undo("too-many-in-progress");
          return { kind: "too-many-in-progress", limit: MAX_IN_PROGRESS };
        }
        await consents.record(
          accountId,
          valid.starring.map((child) => ({
            type: "transfer-abroad" as const,
            details: {
              provider: PHOTO_PROVIDER.name,
              country: PHOTO_PROVIDER.country,
              purpose: "avatar",
              storyId,
              childProfileId: child.childProfileId,
              firstName: child.firstName,
            },
          })),
        );
      } catch (error) {
        await undo("not-created");
        throw error;
      }
      return { kind: "created", storyId, balance: spent.balance };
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

    async list(accountId) {
      const rows = await db
        .select()
        .from(story)
        .where(eq(story.accountId, accountId))
        .orderBy(desc(story.createdAt), desc(story.id));
      const names = await starringOf(rows.map((row) => row.id));
      return rows.map((row) => summaryOf(row, names.get(row.id) ?? []));
    },

    async get(accountId, storyId) {
      const [row] = await db
        .select()
        .from(story)
        .where(and(eq(story.id, storyId), eq(story.accountId, accountId)));
      if (!row) return null;
      const [names, pages] = await Promise.all([
        starringOf([row.id]),
        db
          .select()
          .from(storyPage)
          .where(eq(storyPage.storyId, row.id))
          .orderBy(asc(storyPage.number)),
      ]);
      return {
        ...summaryOf(row, names.get(row.id) ?? []),
        prompt: row.prompt,
        readingLevel: row.readingLevel,
        length: row.length,
        illustrationStyle: row.illustrationStyle,
        tone: row.tone,
        credits: row.credits,
        costUsd: row.costUsd,
        pages: pages.map((page) => ({
          number: page.number,
          text: page.text,
          illustrated: page.imageKey !== null,
        })),
      };
    },

    async pageImage(accountId, storyId, number) {
      const [row] = await db
        .select({ imageKey: storyPage.imageKey })
        .from(storyPage)
        .innerJoin(story, eq(story.id, storyPage.storyId))
        .where(
          and(eq(story.id, storyId), eq(story.accountId, accountId), eq(storyPage.number, number)),
        );
      if (!row?.imageKey) return null;
      const bytes = await storage.get(row.imageKey);
      if (!bytes) return null;
      return { type: imageTypeOf(bytes) ?? "application/octet-stream", bytes };
    },
  };
}
