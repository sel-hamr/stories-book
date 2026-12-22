// What Admins do with Public Stories: the To review queue (new or republished, blocking nothing),
// the Reports queue (open Reports), hide with a reason and restore. Restoring or hiding resolves
// the open Reports, so a restored Story needs fresh Reports to be hidden again.
import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { authUser, publicReport, publicSeries } from "../../db/schema";
import type { StoryLanguage } from "../../stories/index";
import type { ReportReason } from "./types";

export interface ModerationItem {
  seriesId: string;
  accountId: string;
  ownerEmail: string;
  ownerBanned: boolean;
  title: string;
  language: StoryLanguage;
  published: boolean;
  publishedAt: Date;
  reviewedAt: Date | null;
  hidden: { at: Date; by: "reports" | "admin"; reason: string | null } | null;
  /** Open Reports, newest first. */
  reports: { reason: ReportReason; note: string; createdAt: Date }[];
}

export type ModerationResult =
  | { kind: "done"; before: ModerationState; after: ModerationState; ownerId: string }
  | { kind: "not-found" }
  | { kind: "unchanged" };

export interface ModerationState {
  hidden: boolean;
  reviewed: boolean;
}

export interface Moderation {
  /** Published Stories not reviewed yet, oldest first. */
  toReview(): Promise<ModerationItem[]>;
  /** Stories with open Reports or hidden by them, most reported first. */
  reported(): Promise<ModerationItem[]>;
  /** Stories an Admin hid (and no Report since), newest first: where they are restored. */
  hiddenByAdmin(): Promise<ModerationItem[]>;
  /** One Public Story, for its moderation record. */
  item(seriesId: string): Promise<ModerationItem | null>;
  queueSizes(): Promise<{ reviews: number; reports: number }>;
  /** Marks it reviewed (it stays as it is). */
  markReviewed(seriesId: string): Promise<ModerationResult>;
  /** Hides it with the Admin's reason; resolves its open Reports and marks it reviewed. */
  hide(seriesId: string, reason: string): Promise<ModerationResult>;
  /** Shows it again; resolves its open Reports and marks it reviewed. */
  restore(seriesId: string): Promise<ModerationResult>;
}

const QUEUE_LIMIT = 200;

export function createModeration({ db, clock }: { db: Database; clock: Clock }): Moderation {
  const openReports = and(
    isNull(publicReport.resolvedAt),
    eq(publicReport.seriesId, publicSeries.seriesId),
  );
  const openCount = sql<number>`(select count(distinct ${publicReport.reporter})::int from ${publicReport} where ${openReports})`;

  async function items(where: ReturnType<typeof and>, order: ReturnType<typeof asc>[]) {
    const rows = await db
      .select({ series: publicSeries, email: authUser.email, banned: authUser.banned })
      .from(publicSeries)
      .innerJoin(authUser, eq(authUser.id, publicSeries.accountId))
      .where(where)
      .orderBy(...order)
      .limit(QUEUE_LIMIT);
    const result: ModerationItem[] = [];
    for (const { series, email, banned } of rows) {
      const reports = await db
        .select({
          reason: publicReport.reason,
          note: publicReport.note,
          createdAt: publicReport.createdAt,
        })
        .from(publicReport)
        .where(and(eq(publicReport.seriesId, series.seriesId), isNull(publicReport.resolvedAt)))
        .orderBy(desc(publicReport.createdAt))
        .limit(50);
      result.push({
        seriesId: series.seriesId,
        accountId: series.accountId,
        ownerEmail: email,
        ownerBanned: banned,
        title: series.title,
        language: series.language,
        published: series.published,
        publishedAt: series.publishedAt,
        reviewedAt: series.reviewedAt,
        hidden: series.hiddenAt
          ? { at: series.hiddenAt, by: series.hiddenBy ?? "admin", reason: series.hiddenReason }
          : null,
        reports,
      });
    }
    return result;
  }

  const inReview = and(eq(publicSeries.published, true), isNull(publicSeries.reviewedAt));
  // An unpublished Story is private again: it leaves both queues (Admins see private metadata only).
  const inReports = and(
    eq(publicSeries.published, true),
    sql`(${openCount} > 0 or ${publicSeries.hiddenBy} = 'reports')`,
  );

  async function change(
    seriesId: string,
    next: (
      row: typeof publicSeries.$inferSelect,
    ) => Partial<typeof publicSeries.$inferInsert> | null,
  ): Promise<ModerationResult> {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(publicSeries)
        .where(eq(publicSeries.seriesId, seriesId))
        .for("update");
      if (!row) return { kind: "not-found" };
      const set = next(row);
      if (!set) return { kind: "unchanged" };
      const now = clock.now();
      await tx
        .update(publicSeries)
        .set({ reviewedAt: now, ...set })
        .where(eq(publicSeries.seriesId, seriesId));
      await tx
        .update(publicReport)
        .set({ resolvedAt: now })
        .where(and(eq(publicReport.seriesId, seriesId), isNull(publicReport.resolvedAt)));
      const hidden = set.hiddenAt !== undefined ? set.hiddenAt !== null : row.hiddenAt !== null;
      return {
        kind: "done",
        ownerId: row.accountId,
        before: { hidden: row.hiddenAt !== null, reviewed: row.reviewedAt !== null },
        after: { hidden, reviewed: true },
      };
    });
  }

  return {
    toReview: () => items(inReview, [asc(publicSeries.publishedAt)]),
    reported: () => items(inReports, [desc(openCount), desc(publicSeries.hiddenAt)]),
    hiddenByAdmin: () =>
      items(
        and(
          eq(publicSeries.published, true),
          eq(publicSeries.hiddenBy, "admin"),
          sql`${openCount} = 0`,
        ),
        [desc(publicSeries.hiddenAt)],
      ),
    async item(seriesId) {
      const [found] = await items(eq(publicSeries.seriesId, seriesId), [
        asc(publicSeries.seriesId),
      ]);
      return found ?? null;
    },
    async queueSizes() {
      const [reviews] = await db.select({ total: count() }).from(publicSeries).where(inReview);
      const [reports] = await db.select({ total: count() }).from(publicSeries).where(inReports);
      return { reviews: reviews?.total ?? 0, reports: reports?.total ?? 0 };
    },
    // Marking reviewed leaves the Reports open: it is only the To review queue's answer.
    async markReviewed(seriesId) {
      const [row] = await db
        .update(publicSeries)
        .set({ reviewedAt: clock.now() })
        .where(and(eq(publicSeries.seriesId, seriesId), isNull(publicSeries.reviewedAt)))
        .returning();
      if (!row) {
        const [exists] = await db
          .select({ id: publicSeries.seriesId })
          .from(publicSeries)
          .where(eq(publicSeries.seriesId, seriesId));
        return exists ? { kind: "unchanged" } : { kind: "not-found" };
      }
      const state = { hidden: row.hiddenAt !== null };
      return {
        kind: "done",
        ownerId: row.accountId,
        before: { ...state, reviewed: false },
        after: { ...state, reviewed: true },
      };
    },
    hide: (seriesId, reason) =>
      change(seriesId, (row) =>
        row.hiddenAt && row.hiddenBy === "admin" && row.hiddenReason === reason
          ? null
          : { hiddenAt: clock.now(), hiddenBy: "admin", hiddenReason: reason },
      ),
    restore: (seriesId) =>
      change(seriesId, (row) =>
        row.hiddenAt ? { hiddenAt: null, hiddenBy: null, hiddenReason: null } : null,
      ),
  };
}
