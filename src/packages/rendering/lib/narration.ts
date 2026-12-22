// Narration: a Pro Parent adds it to a finished Story for its admin-set Credits. It is recorded in
// the background like a generation: a lease so one runner at a time, each page retried, progress
// kept page by page (a resumed run skips pages already read), and a refund on final failure.
import { and, asc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { storyNarration } from "../../db/schema";
import { derivedKeys, type StoryView } from "../../stories/index";
import type { AddNarrationResult, NarrationView, RenderingDependencies } from "./types";

/** How long a runner owns a narration without progress before another may take it over. */
const LEASE_MS = 10 * 60_000;

/** Each page is tried this many times before the narration fails. */
export const NARRATION_ATTEMPTS = 3;

class LeaseLost extends Error {}

type NarrationRow = typeof storyNarration.$inferSelect;

export function createNarration(deps: RenderingDependencies) {
  const { db, clock, billing, storage, ai, stories } = deps;
  const leaseEnd = () => new Date(clock.now().getTime() + LEASE_MS);

  const rowOf = async (storyId: string) =>
    (await db.select().from(storyNarration).where(eq(storyNarration.storyId, storyId)))[0] ?? null;

  async function claim(storyId: string): Promise<NarrationRow | null> {
    const [row] = await db
      .update(storyNarration)
      .set({ status: "generating", leaseUntil: leaseEnd(), leaseToken: crypto.randomUUID() })
      .where(
        and(
          eq(storyNarration.storyId, storyId),
          inArray(storyNarration.status, ["queued", "generating"]),
          or(isNull(storyNarration.leaseUntil), lt(storyNarration.leaseUntil, clock.now())),
        ),
      )
      .returning();
    return row ?? null;
  }

  const held = (row: NarrationRow) =>
    and(
      eq(storyNarration.storyId, row.storyId),
      eq(storyNarration.status, "generating"),
      eq(storyNarration.leaseToken, row.leaseToken ?? ""),
    );

  /**
   * Extends the lease, and counts a page read (with its cost) when given; LeaseLost when another
   * runner took over or the Story is gone.
   */
  async function renew(
    row: NarrationRow,
    read?: { pagesDone: number; costUsd: number },
  ): Promise<void> {
    const progress = read && {
      pagesDone: read.pagesDone,
      costUsd: sql`${storyNarration.costUsd} + ${read.costUsd}`,
    };
    const renewed = await db
      .update(storyNarration)
      .set({ ...progress, leaseUntil: leaseEnd() })
      .where(held(row))
      .returning({ storyId: storyNarration.storyId });
    if (renewed.length === 0) throw new LeaseLost();
  }

  /** The type of each stored page, next to its audio, since MP3 and WAV (dev) both occur. */
  const typeKey = (storyId: string, page: number) => `${derivedKeys.audio(storyId, page)}.type`;

  async function deleteAudio(storyId: string, pages: number): Promise<void> {
    for (let page = 1; page <= pages; page += 1) {
      await storage.delete(derivedKeys.audio(storyId, page));
      await storage.delete(typeKey(storyId, page));
    }
  }

  async function settle(row: NarrationRow, outcome: Partial<NarrationRow>): Promise<boolean> {
    const settled = await db
      .update(storyNarration)
      .set({ ...outcome, finishedAt: clock.now(), leaseUntil: null, leaseToken: null })
      .where(held(row))
      .returning({ storyId: storyNarration.storyId });
    return settled.length > 0;
  }

  /** Reads one page aloud, each try under a renewed lease; the file is stored, then counted. */
  async function readPage(row: NarrationRow, story: StoryView, index: number) {
    const page = story.pages[index];
    if (!page) throw new Error(`Page ${index + 1} is missing`);
    let lastError: unknown;
    for (let tries = 0; tries < NARRATION_ATTEMPTS; tries += 1) {
      await renew(row);
      let spoken: Awaited<ReturnType<typeof ai.generateSpeech>>;
      try {
        spoken = await ai.generateSpeech({ text: page.text, language: story.language });
      } catch (error) {
        lastError = error;
        continue;
      }
      await storage.put(derivedKeys.audio(story.id, page.number), spoken.audio);
      await storage.put(typeKey(story.id, page.number), new TextEncoder().encode(spoken.type));
      try {
        await renew(row, { pagesDone: index + 1, costUsd: spoken.costUsd ?? 0 });
      } catch (error) {
        // The Story was deleted meanwhile: its files are already gone, so this one must go too.
        if (!(await rowOf(story.id))) await deleteAudio(story.id, page.number);
        throw error;
      }
      return;
    }
    throw lastError;
  }

  /**
   * Refunded, so nothing of it stays: its pages are deleted while this runner still holds the
   * lease (a retry can't start before), then it settles as failed and the Credits go back.
   */
  async function fail(row: NarrationRow, error: unknown): Promise<void> {
    const [current] = await db
      .select({ pagesDone: storyNarration.pagesDone })
      .from(storyNarration)
      .where(held(row));
    if (!current) return;
    await deleteAudio(row.storyId, current.pagesDone);
    const failure = error instanceof Error ? error.message : String(error);
    if (await settle(row, { status: "failed", failure, pagesDone: 0 })) {
      await billing.refund(row.spendId, `narration:${row.storyId}:failed`);
    }
  }

  async function view(accountId: string, story: StoryView): Promise<NarrationView> {
    const [row, { narration: allowed }, balance, cost] = await Promise.all([
      rowOf(story.id),
      billing.entitlements(accountId),
      billing.balance(accountId),
      billing.costOf(["narration"]),
    ]);
    const open = !row || row.status === "failed";
    return {
      status: row?.status ?? null,
      pagesDone: row?.pagesDone ?? 0,
      pageCount: story.pages.length,
      credits: row?.credits ?? cost,
      price: cost,
      allowed,
      canAdd: allowed && open && story.status === "ready" && balance.total >= cost,
      balance,
    };
  }

  return {
    async narration(accountId: string, storyId: string): Promise<NarrationView | null> {
      const story = await stories.get(accountId, storyId);
      return story ? view(accountId, story) : null;
    },

    async add(accountId: string, storyId: string): Promise<AddNarrationResult> {
      const story = await stories.get(accountId, storyId);
      if (!story) return { kind: "not-found" };
      if (story.status !== "ready") return { kind: "not-ready" };
      if (!(await billing.entitlements(accountId)).narration) return { kind: "not-allowed" };
      const existing = await rowOf(storyId);
      if (existing && existing.status !== "failed") return { kind: "already-narrated" };
      const cost = await billing.costOf(["narration"]);
      const spent = await billing.spend(accountId, cost, `narration:${storyId}`);
      if (spent.kind === "insufficient") {
        return { kind: "insufficient-credits", cost, balance: spent.balance };
      }
      const fresh = {
        status: "queued" as const,
        pagesDone: 0,
        credits: cost,
        spendId: spent.spendId,
        costUsd: 0,
        failure: null,
        leaseUntil: null,
        leaseToken: null,
        createdAt: clock.now(),
        finishedAt: null,
      };
      // Only a failed narration is replaced, so two tabs can't both start one.
      const written = await db
        .insert(storyNarration)
        .values({ storyId, accountId, ...fresh })
        .onConflictDoUpdate({
          target: storyNarration.storyId,
          set: fresh,
          setWhere: eq(storyNarration.status, "failed"),
        })
        .returning({ storyId: storyNarration.storyId });
      if (written.length === 0) {
        await billing.refund(spent.spendId, `narration:${storyId}:duplicate`);
        return { kind: "already-narrated" };
      }
      return { kind: "queued", balance: spent.balance };
    },

    async narrate(storyId: string): Promise<void> {
      const row = await claim(storyId);
      if (!row) return;
      try {
        const story = await stories.get(row.accountId, storyId);
        if (!story) throw new Error("The Story is gone");
        for (let index = row.pagesDone; index < story.pages.length; index += 1) {
          await readPage(row, story, index);
        }
      } catch (error) {
        if (error instanceof LeaseLost) return;
        console.error(`[narration] Story ${storyId} failed`, error);
        await fail(row, error);
        return;
      }
      await settle(row, { status: "ready" });
    },

    async unfinished(): Promise<string[]> {
      const rows = await db
        .select({ storyId: storyNarration.storyId })
        .from(storyNarration)
        .where(inArray(storyNarration.status, ["queued", "generating"]))
        .orderBy(asc(storyNarration.createdAt));
      return rows.map((row) => row.storyId);
    },

    async pageAudio(accountId: string, storyId: string, page: number) {
      const row = await rowOf(storyId);
      if (!row || row.accountId !== accountId || row.status === "failed") return null;
      // Pages play as soon as they are recorded, before the rest is done.
      if (page < 1 || page > row.pagesDone) return null;
      const [bytes, type] = await Promise.all([
        storage.get(derivedKeys.audio(storyId, page)),
        storage.get(typeKey(storyId, page)),
      ]);
      if (!bytes) return null;
      return { type: type ? new TextDecoder().decode(type) : "audio/mpeg", bytes };
    },
  };
}
