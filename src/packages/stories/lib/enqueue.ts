// Queuing a Story, shared by a new Series and the next Chapter of one: abuse limit, Credit debit,
// photos stored, rows written, transfer consents recorded, and everything undone on failure.
import { and, count, eq, inArray, max, sql } from "drizzle-orm";
import type { StoryLength } from "../../billing/index";
import { createConsents } from "../../consents/index";
import type { Database } from "../../db/index";
import { story, storyChild, storySeries } from "../../db/schema";
import { storageKeys } from "./files";
import { MAX_IN_PROGRESS, PHOTO_PROVIDER } from "./options";
import type { CreateStoryResult, StoriesDependencies } from "./types";

export type StoryRow = typeof story.$inferSelect;

/** One starring child of the Story being queued: a new photo, or an inherited Avatar. */
export interface CastMember {
  childProfileId: string | null;
  firstName: string;
  age: number;
  preferences: string;
  photo?: Uint8Array;
  avatarKey?: string | null;
}

export interface Queued {
  accountId: string;
  /** Continue the Series after this Chapter, which must still be its latest; or start a new one. */
  after?: { seriesId: string; chapter: number };
  /** A new Series remixed from a Public Story: its direct parent and first original. */
  remix?: { of: string; origin: string };
  length: StoryLength;
  fields: Pick<
    StoryRow,
    | "mode"
    | "theme"
    | "prompt"
    | "readingLevel"
    | "illustrationStyle"
    | "tone"
    | "language"
    | "secondaryCharacters"
    | "hd"
  >;
  cast: CastMember[];
}

/** One Story write at a time per Account: creating, continuing and deleting take this lock. */
export async function lockAccount(tx: Pick<Database, "execute">, accountId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`stories:${accountId}`}))`);
}

type Outcome = "inserted" | "too-many-in-progress" | "not-continuable";

export function createEnqueue(deps: StoriesDependencies) {
  const { db, clock, billing, storage } = deps;
  const consents = createConsents({ db, clock });

  async function inProgress(accountId: string, tx: Pick<Database, "select"> = db) {
    const [row] = await tx
      .select({ total: count() })
      .from(story)
      .where(and(eq(story.accountId, accountId), inArray(story.status, ["queued", "generating"])));
    return row?.total ?? 0;
  }

  async function quote(accountId: string, length: StoryLength) {
    const [cost, balance] = await Promise.all([
      billing.costOf([`story-${length}`]),
      billing.balance(accountId),
    ]);
    return { cost, balance, enough: balance.total >= cost };
  }

  async function enqueue(queued: Queued): Promise<CreateStoryResult | { kind: "not-continuable" }> {
    const { accountId } = queued;
    if ((await inProgress(accountId)) >= MAX_IN_PROGRESS) {
      return { kind: "too-many-in-progress", limit: MAX_IN_PROGRESS };
    }
    const { cost } = await quote(accountId, queued.length);
    const storyId = crypto.randomUUID();
    const spent = await billing.spend(accountId, cost, `story:${storyId}`);
    if (spent.kind === "insufficient") {
      return { kind: "insufficient-credits", cost, balance: spent.balance };
    }
    const now = clock.now();
    const seriesId = queued.after?.seriesId ?? crypto.randomUUID();
    const photoKeys = queued.cast.map((child, position) =>
      child.photo ? storageKeys.photo(storyId, position) : null,
    );
    const undo = async (reason: string) => {
      if (queued.after) await db.delete(story).where(eq(story.id, storyId));
      else await db.delete(storySeries).where(eq(storySeries.id, seriesId));
      await Promise.all(photoKeys.map((key) => key && storage.delete(key)));
      await billing.refund(spent.spendId, `story:${storyId}:${reason}`);
    };
    try {
      await Promise.all(
        queued.cast.map((child, position) => {
          const key = photoKeys[position];
          return key && child.photo ? storage.put(key, child.photo) : undefined;
        }),
      );
      const outcome = await db.transaction(async (tx): Promise<Outcome> => {
        // So two tabs can't both slip under the limit, or both continue the same Chapter.
        await lockAccount(tx, accountId);
        if ((await inProgress(accountId, tx)) >= MAX_IN_PROGRESS) return "too-many-in-progress";
        let chapter = 1;
        if (queued.after) {
          const [last] = await tx
            .select({ chapter: max(story.chapter) })
            .from(story)
            .where(eq(story.seriesId, seriesId));
          // Deleted or already continued since it was read: its Avatars may be gone.
          if (last?.chapter !== queued.after.chapter) return "not-continuable";
          chapter = last.chapter + 1;
        } else {
          await tx.insert(storySeries).values({
            id: seriesId,
            accountId,
            createdAt: now,
            remixOf: queued.remix?.of ?? null,
            remixOrigin: queued.remix?.origin ?? null,
          });
        }
        await tx.insert(story).values({
          ...queued.fields,
          id: storyId,
          accountId,
          seriesId,
          chapter,
          length: queued.length,
          status: "queued",
          credits: cost,
          spendId: spent.spendId,
          createdAt: now,
        });
        await tx.insert(storyChild).values(
          queued.cast.map(({ photo: _photo, ...child }, position) => ({
            ...child,
            storyId,
            position,
            photoKey: photoKeys[position] ?? null,
            avatarKey: child.avatarKey ?? null,
          })),
        );
        return "inserted";
      });
      if (outcome !== "inserted") {
        await undo(outcome);
        return outcome === "not-continuable"
          ? { kind: outcome }
          : { kind: outcome, limit: MAX_IN_PROGRESS };
      }
      const photographed = queued.cast.filter((child) => child.photo);
      if (photographed.length > 0) {
        await consents.record(
          accountId,
          photographed.map((child) => ({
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
      }
    } catch (error) {
      await undo("not-created");
      throw error;
    }
    return { kind: "created", storyId, balance: spent.balance };
  }

  return { enqueue, quote };
}
