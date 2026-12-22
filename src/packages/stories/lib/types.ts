import type { Ai } from "../../ai/index";
import type { Balance, Billing, StoryLength } from "../../billing/index";
import type { CatalogueLabels } from "../../catalogue/index";
import type { Children } from "../../children/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { Email } from "../../email/index";
import type { Storage } from "../../storage/index";
import type { ReadingLevel, StoryLanguage } from "./options";

export type StoryStatus = "queued" | "generating" | "ready" | "failed";

/** How a Story starts: a ready-made Theme, the Parent's prompt, or their own text to paginate. */
export type StoryStart =
  | { mode: "theme"; theme: string }
  | { mode: "prompt"; prompt: string }
  | { mode: "own-text"; text: string };

/** What a Parent fills in to create a Story. */
export interface StoryInput {
  start: StoryStart;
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
  /** Up to 3 characters described in text only (a pet, a grandparent), with no Avatar. */
  secondaryCharacters?: string[];
}

/**
 * What a Parent fills in to continue a Series with the next Chapter. The cast, their Avatars, the
 * Illustration Style, Tone and Language are inherited.
 */
export interface ChapterInput {
  /** What happens next. */
  prompt: string;
  length: StoryLength;
  /** Defaults from the youngest starring child's age. */
  readingLevel?: ReadingLevel;
  /** Child Profiles joining the cast. Each needs a photo and the transfer consent. */
  addChildIds?: string[];
  photos?: Record<string, Uint8Array>;
  transferConsent?: boolean;
  /** Secondary Characters joining the inherited ones (3 at most in all). */
  secondaryCharacters?: string[];
  /** Locked to the Series: anything else is refused. */
  illustrationStyle?: string;
  /** Locked to the Series: anything else is refused. */
  language?: StoryLanguage;
}

/**
 * What a Parent picks to Remix a Public Story: their own children (each with a photo), and
 * optionally another Illustration Style and Language. The rest comes from the Public Story.
 */
export type RemixInput = Pick<
  StoryInput,
  "childIds" | "photos" | "transferConsent" | "length" | "illustrationStyle" | "language"
>;

/** The Public Story a Remix starts from, its text already recast with the remixer's children. */
export interface RemixSource {
  /** The Series remixed (the direct parent) and the first original of its chain. */
  seriesId: string;
  originSeriesId: string;
  /** Entered in own-text mode: the AI keeps the words (translating them) and re-illustrates. */
  text: string;
  theme: string | null;
  tone: string;
  readingLevel: ReadingLevel;
  secondaryCharacters: string[];
}

export type InvalidField =
  "prompt" | "children" | "photos" | "consent" | "length" | "options" | "secondary-characters";

export type CreateStoryResult =
  | { kind: "created"; storyId: string; balance: Balance }
  | { kind: "invalid"; field: InvalidField }
  | { kind: "too-many-in-progress"; limit: number }
  | { kind: "insufficient-credits"; cost: number; balance: Balance };

export type ContinueResult =
  | CreateStoryResult
  | { kind: "not-found" }
  /** Only the latest Chapter of a Series continues, once it is ready. */
  | { kind: "not-continuable" };

export type RemoveStoryResult =
  { kind: "removed" } | { kind: "not-found" } | { kind: "in-progress" };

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
  /** Whether illustrations are drawn in HD on this Plan. */
  hd: boolean;
  /** The catalogue's active Themes, Illustration Styles and Tones, in order. */
  themes: CatalogueChoice[];
  styles: CatalogueChoice[];
  tones: CatalogueChoice[];
}

/** One item a Parent may pick, labelled in each UI language. */
export interface CatalogueChoice {
  id: string;
  labels: CatalogueLabels;
}

export interface StoryPage {
  number: number;
  text: string;
  /** Whether the illustration is ready (read it with `pageImage`). */
  illustrated: boolean;
}

export interface StorySummary {
  id: string;
  seriesId: string;
  /** Position in its Series, from 1. Deleted Chapters leave gaps. */
  chapter: number;
  title: string | null;
  status: StoryStatus;
  language: StoryLanguage;
  pageCount: number;
  starring: string[];
  createdAt: Date;
}

/** A Series in the library: its Chapters in order. */
export interface SeriesSummary {
  id: string;
  chapters: StorySummary[];
}

export interface StoryView extends StorySummary {
  start: StoryStart;
  readingLevel: ReadingLevel;
  length: StoryLength;
  illustrationStyle: string;
  tone: string;
  secondaryCharacters: string[];
  /** The starring Child Profiles' ids, in order; null for a deleted profile. */
  starringProfileIds: (string | null)[];
  hd: boolean;
  credits: number;
  /** What the generation cost in AI calls, in USD. */
  costUsd: number;
  /** Whether a next Chapter can start from this Story now. */
  continuable: boolean;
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
   * Queues a Remix: a new Series from a Public Story's text, recast with the Account's children,
   * like `create` (photos, consent, Credits). The Series records its direct parent and first original.
   */
  remix(accountId: string, input: RemixInput, source: RemixSource): Promise<CreateStoryResult>;
  /** Queues the next Chapter of the Series this Story ends, like `create`. */
  continue(accountId: string, storyId: string, input: ChapterInput): Promise<ContinueResult>;
  /**
   * Runs a queued Story's generation to the end: Avatars (photos deleted), text, one illustration
   * per page. Each AI call is retried; on final failure the Story fails and its Credits are refunded.
   * Calling it again resumes from what is already done; a finished Story is left alone.
   */
  generate(storyId: string): Promise<void>;
  /** Ids of Stories waiting for or stuck in generation, oldest first (for a sweep). */
  unfinished(): Promise<string[]>;
  /** Every Story of the Account, newest first. */
  list(accountId: string): Promise<StorySummary[]>;
  /** The Account's Stories grouped by Series, the most recently extended Series first. */
  library(accountId: string): Promise<SeriesSummary[]>;
  get(accountId: string, storyId: string): Promise<StoryView | null>;
  pageImage(accountId: string, storyId: string, page: number): Promise<PageImage | null>;
  /**
   * Deletes a finished Story and its files. Credits are never refunded. The rest of its Series
   * stays; Avatars go once no Chapter uses them, so with the Series' last Chapter.
   */
  remove(accountId: string, storyId: string): Promise<RemoveStoryResult>;
}
