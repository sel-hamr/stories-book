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
  const { db, clock, billing, storage, speech, stories } = deps;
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

  /** Records one page's progress (and cost) if this runner still holds the lease. */
  async function progress(row: NarrationRow, pagesDone: number, costUsd: number) {
    const done = await db
      .update(storyNarration)
      .set({
        pagesDone,
        costUsd: sql`${storyNarration.costUsd} + ${costUsd}`,
        leaseUntil: leaseEnd(),
      })
      .where(held(row))
      .returning({ storyId: storyNarration.storyId });
    if (done.length === 0) throw new LeaseLost();
  }

  async function settle(row: NarrationRow, outcome: Partial<NarrationRow>): Promise<boolean> {
    const settled = await db
      .update(storyNarration)
      .set({ ...outcome, finishedAt: clock.now(), leaseUntil: null, leaseToken: null })
      .where(held(row))
      .returning({ storyId: storyNarration.storyId });
    return settled.length > 0;
  }

  async function readPage(row: NarrationRow, story: StoryView, index: number) {
    const page = story.pages[index];
    if (!page) throw new Error(`Page ${index + 1} is missing`);
    let lastError: unknown;
    for (let tries = 0; tries < NARRATION_ATTEMPTS; tries += 1) {
      try {
        const spoken = await speech.speak({ text: page.text, language: story.language });
        await storage.put(derivedKeys.audio(story.id, page.number), spoken.audio);
        await progress(row, index + 1, spoken.costUsd);
        return;
      } catch (error) {
        if (error instanceof LeaseLost) throw error;
        lastError = error;
      }
    }
    throw lastError;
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
      credits: row && row.status !== "failed" ? row.credits : cost,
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
        const failure = error instanceof Error ? error.message : String(error);
        if (await settle(row, { status: "failed", failure })) {
          await billing.refund(row.spendId, `narration:${storyId}:failed`);
          // Refunded, so nothing of it stays: a retry records every page again.
          const pages = (await rowOf(storyId))?.pagesDone ?? 0;
          for (let page = 1; page <= pages; page += 1) {
            await storage.delete(derivedKeys.audio(storyId, page));
          }
          await db
            .update(storyNarration)
            .set({ pagesDone: 0 })
            .where(eq(storyNarration.storyId, storyId));
        }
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
      const bytes = await storage.get(derivedKeys.audio(storyId, page));
      if (!bytes) return null;
      const wav = Buffer.from(bytes.slice(0, 4)).toString("ascii") === "RIFF";
      return { type: wav ? "audio/wav" : "audio/mpeg", bytes };
    },
  };
}
