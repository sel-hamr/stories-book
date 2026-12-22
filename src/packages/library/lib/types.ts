import type { PublicName } from "../../db/schema";
import type {
  CreateStoryResult,
  PageImage,
  ReadingLevel,
  RemixInput,
  StoryLanguage,
} from "../../stories/index";

export type { PublicName };

export const REPORT_REASONS = ["inappropriate", "no-consent", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** How the Parent shows one child of the cast: by Pseudonym (default) or real first name. */
export interface NameChoice {
  shownAs: "pseudonym" | "real";
  pseudonym: string;
  /** Other spellings of the name to replace as well (another script, a nickname). */
  spellings?: string[];
}

export interface PublishInput {
  /** One choice per child of the cast, in the order `publishForm` lists them. */
  names: NameChoice[];
  /** "I am the guardian of these children and agree to them being public." */
  consent: boolean;
}

export type PublishResult =
  | { kind: "published" }
  | { kind: "not-found" }
  /** No Chapter of the Series is ready yet. */
  | { kind: "not-ready" }
  | { kind: "consent-required" }
  | { kind: "invalid-names" };

/** Where a Series stands in the library, as its owner sees it. */
export interface PublicStatus {
  published: boolean;
  /** Hidden by Reports (until an Admin reviews it) or by an Admin, with the reason. */
  hidden: { by: "reports" | "admin"; reason: string | null } | null;
  /** The choices of the last publishing. */
  names: PublicName[];
}

/** What the publish form needs: the cast, suggested Pseudonyms, and what was chosen before. */
export interface PublishForm {
  seriesId: string;
  language: StoryLanguage;
  cast: { name: string; suggested: string }[];
  status: PublicStatus | null;
  /** The first page of the first ready Chapter, to preview the substitution. */
  sample: string;
}

/** One side of a Remix's attribution; null when that Story is no longer available. */
export type AttributionLink = { seriesId: string; title: string } | null;

export interface Attribution {
  /** The first original of the chain. */
  origin: AttributionLink;
  /** The Story remixed directly; absent when it is the first original. */
  parent?: AttributionLink;
}

export interface LibraryQuery {
  language?: StoryLanguage;
  theme?: string;
  tone?: string;
  readingLevel?: ReadingLevel;
  /** Title search. */
  q?: string;
  sort?: "newest" | "remixed";
  page?: number;
}

export interface PublicCard {
  seriesId: string;
  title: string;
  language: StoryLanguage;
  theme: string | null;
  tone: string;
  readingLevel: ReadingLevel;
  /** The children as shown: Pseudonyms or real first names. */
  starring: string[];
  chapters: number;
  remixes: number;
  publishedAt: Date;
  /** The Chapter whose first page is the card's picture. */
  coverStoryId: string;
}

export interface PublicChapter {
  id: string;
  chapter: number;
  title: string;
  pages: { number: number; text: string; illustrated: boolean }[];
}

/** Who is reading: the owner may still open a hidden or unpublished Story; an Admin, a hidden one. */
export interface Viewer {
  accountId?: string;
  admin?: boolean;
}

export interface PublicStoryView extends Omit<PublicCard, "coverStoryId"> {
  /** The viewer owns it. */
  mine: boolean;
  /** Not in the library now (hidden, unpublished or owner banned): only its owner (or an Admin, when hidden) sees it. */
  visible: boolean;
  hidden: PublicStatus["hidden"];
  length: RemixInput["length"];
  illustrationStyle: string;
  attribution: Attribution | null;
  /** The first Chapter's children as shown: a remixer's children take these places, in order. */
  remixPlaces: string[];
  chapterList: PublicChapter[];
}

export type ReportResult = "received" | "not-found" | "rate-limited" | "invalid";

export type RemixResult = CreateStoryResult | { kind: "not-found" };

export interface Library {
  publishForm(accountId: string, seriesId: string): Promise<PublishForm | null>;
  /**
   * Publishes the whole Series (records the consent with the children's names, substitutes the
   * Pseudonyms) or updates the choices. Its later Chapters go public with it, unless they star a
   * child this consent didn't name: those wait for the next publishing.
   */
  publish(accountId: string, seriesId: string, input: PublishInput): Promise<PublishResult>;
  unpublish(accountId: string, seriesId: string): Promise<"done" | "not-found">;
  status(accountId: string, seriesId: string): Promise<PublicStatus | null>;
  /** A Remix's credits, for its owner; null when the Series is not a Remix. */
  attribution(seriesId: string): Promise<Attribution | null>;

  /** Visible Public Stories (published, not hidden, owner not banned), 24 per page. */
  browse(query: LibraryQuery): Promise<{ cards: PublicCard[]; more: boolean }>;
  read(seriesId: string, viewer?: Viewer): Promise<PublicStoryView | null>;
  pageImage(
    seriesId: string,
    storyId: string,
    page: number,
    viewer?: Viewer,
  ): Promise<PageImage | null>;
  /** Every visible Public Story, for the sitemap. */
  listed(): Promise<{ seriesId: string; updatedAt: Date }[]>;
  /**
   * A Report from anyone. `reporter` is an opaque key (the Account, or a hash of the visitor):
   * 3 distinct reporters hide the Story, one "my child without consent" hides it at once.
   */
  report(
    seriesId: string,
    reason: ReportReason,
    note: string,
    reporter: string,
  ): Promise<ReportResult>;

  /**
   * What a Remix of this visible Public Story costs the Account: the first Chapter's length when
   * the Plan allows it, else the longest it allows. Null when it can't be remixed.
   */
  remixQuote(
    accountId: string,
    seriesId: string,
  ): Promise<{ length: RemixInput["length"]; cost: number; balance: number } | null>;
  /**
   * Queues a Remix of a visible Public Story's first Chapter, recast with the Account's children,
   * at the length `remixQuote` gives (the input's length is ignored).
   */
  remix(accountId: string, seriesId: string, input: RemixInput): Promise<RemixResult>;
}
