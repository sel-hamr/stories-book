import type { Ai } from "../../ai/index";
import type { Balance, Billing } from "../../billing/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { PdfRenderer } from "../../pdf/index";
import type { Storage } from "../../storage/index";
import type { PdfVariant, Stories } from "../../stories/index";

export interface RenderingDependencies {
  db: Database;
  clock: Clock;
  billing: Billing;
  storage: Storage;
  pdf: PdfRenderer;
  /** Reads pages aloud with the speech model, through OpenRouter like every AI call. */
  ai: Pick<Ai, "generateSpeech">;
  /** Read only: which Stories are the Account's, their pages and illustrations. */
  stories: Stories;
}

export interface StoryPdf {
  /** A file name made from the title, safe in a Content-Disposition header. */
  fileName: string;
  variant: PdfVariant;
  bytes: Uint8Array;
}

export type PdfResult =
  | { kind: "pdf"; pdf: StoryPdf }
  | { kind: "not-found" }
  /** Only a finished Story prints. */
  | { kind: "not-ready" };

export type NarrationStatus = "queued" | "generating" | "ready" | "failed";

/** What the reader shows about narration, and what adding it would cost. */
export interface NarrationView {
  /** Null while the Story has none. */
  status: NarrationStatus | null;
  /** Pages read aloud so far. */
  pagesDone: number;
  pageCount: number;
  /** Credits it cost (refunded when it failed), or the price when there is none yet. */
  credits: number;
  /** What adding it (or trying again) costs now: the admin-set narration price. */
  price: number;
  /** Whether the Plan includes narration. */
  allowed: boolean;
  /** Whether the Parent may start it now: allowed, Story ready, none yet or failed, and enough Credits. */
  canAdd: boolean;
  balance: Balance;
}

export type AddNarrationResult =
  | { kind: "queued"; balance: Balance }
  | { kind: "not-found" }
  | { kind: "not-ready" }
  /** The Plan doesn't include narration (Free). */
  | { kind: "not-allowed" }
  | { kind: "already-narrated" }
  | { kind: "insufficient-credits"; cost: number; balance: Balance };

export interface PageAudio {
  type: string;
  bytes: Uint8Array;
}

export interface Rendering {
  /**
   * The Story as a PDF: clean when the Plan has the clean PDF feature, watermarked otherwise.
   * Printed once per variant, then served from storage.
   */
  pdf(accountId: string, storyId: string): Promise<PdfResult>;
  /** Which PDF this Parent's Plan gives now, to say so before downloading. */
  pdfVariant(accountId: string): Promise<PdfVariant>;
  /** Narration state for the reader. Null when the Story is not the Account's. */
  narration(accountId: string, storyId: string): Promise<NarrationView | null>;
  /** Debits the narration's Credits and queues it. A failed narration can be tried again. */
  addNarration(accountId: string, storyId: string): Promise<AddNarrationResult>;
  /**
   * Records every page not yet read, each call retried; on final failure the narration fails and
   * its Credits are refunded. Calling it again resumes; a finished narration is left alone.
   */
  narrate(storyId: string): Promise<void>;
  /** Ids of Stories whose narration waits or is stuck, oldest first (for the sweep). */
  unfinishedNarrations(): Promise<string[]>;
  /** One page's narration, only for its own Parent. */
  pageAudio(accountId: string, storyId: string, page: number): Promise<PageAudio | null>;
}
