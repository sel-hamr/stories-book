// What the business sees of Stories without reading them: metadata only (title, status, date,
// Credits), failed generations and their refund, and the files to purge with an Account.
import { asc, desc, eq, inArray } from "drizzle-orm";
import type { Billing } from "../../billing/index";
import type { Database } from "../../db/index";
import { story, storyChild, storyPage } from "../../db/schema";
import type { Storage } from "../../storage/index";
import { derivedKeys } from "./files";
import type { StoryStatus } from "./types";

/** A Story as an Admin may see a private one: no text, no pictures, no children. */
export interface StoryMetadata {
  id: string;
  seriesId: string;
  chapter: number;
  title: string | null;
  status: StoryStatus;
  credits: number;
  createdAt: Date;
}

export interface FailedGeneration extends StoryMetadata {
  accountId: string;
  failure: string | null;
  finishedAt: Date | null;
  costUsd: number;
  /** Whether its Credits went back (generation refunds on failure; a crash may skip it). */
  refunded: boolean;
}

export type RefundResult = "refunded" | "already-refunded" | "not-failed";

export interface StoryRecords {
  /** Every Story of the Account, newest first, as metadata. */
  ofAccount(accountId: string): Promise<StoryMetadata[]>;
  /** Failed generations, newest first. */
  failed(): Promise<FailedGeneration[]>;
  /** Gives a failed Story's Credits back to the buckets they came from, once. */
  refund(storyId: string): Promise<RefundResult>;
  /** Deletes the stored files (photos, Avatars, pages, audio, PDFs) of every Story the Account owns. */
  purgeFiles(accountId: string): Promise<void>;
}

const METADATA = {
  id: story.id,
  seriesId: story.seriesId,
  chapter: story.chapter,
  title: story.title,
  status: story.status,
  credits: story.credits,
  createdAt: story.createdAt,
};

export function createStoryRecords({
  db,
  billing,
  storage,
}: {
  db: Database;
  billing: Billing;
  storage: Storage;
}): StoryRecords {
  return {
    ofAccount: (accountId) =>
      db
        .select(METADATA)
        .from(story)
        .where(eq(story.accountId, accountId))
        .orderBy(desc(story.createdAt), asc(story.id)),

    async failed() {
      const rows = await db
        .select({
          ...METADATA,
          accountId: story.accountId,
          failure: story.failure,
          finishedAt: story.finishedAt,
          costUsd: story.costUsd,
          spendId: story.spendId,
        })
        .from(story)
        .where(eq(story.status, "failed"))
        .orderBy(desc(story.createdAt), asc(story.id))
        .limit(200);
      return Promise.all(
        rows.map(async ({ spendId, ...row }) => ({
          ...row,
          refunded: await billing.refunded(spendId),
        })),
      );
    },

    async refund(storyId) {
      const [row] = await db
        .select({ status: story.status, spendId: story.spendId })
        .from(story)
        .where(eq(story.id, storyId));
      if (row?.status !== "failed") return "not-failed";
      const now = await billing.refund(row.spendId, `story:${storyId}:admin-refund`);
      return now ? "refunded" : "already-refunded";
    },

    async purgeFiles(accountId) {
      const ids = (
        await db.select({ id: story.id }).from(story).where(eq(story.accountId, accountId))
      ).map((row) => row.id);
      if (ids.length === 0) return;
      const [cast, pages] = await Promise.all([
        db.select().from(storyChild).where(inArray(storyChild.storyId, ids)),
        db
          .select({ storyId: storyPage.storyId, imageKey: storyPage.imageKey })
          .from(storyPage)
          .where(inArray(storyPage.storyId, ids)),
      ]);
      const keys = new Set<string>();
      for (const child of cast) {
        if (child.photoKey) keys.add(child.photoKey);
        if (child.avatarKey) keys.add(child.avatarKey);
      }
      for (const page of pages) if (page.imageKey) keys.add(page.imageKey);
      for (const id of ids) {
        const pageCount = pages.filter((page) => page.storyId === id).length;
        for (const key of derivedKeys.all(id, pageCount)) keys.add(key);
      }
      for (const key of keys) await storage.delete(key);
    },
  };
}
