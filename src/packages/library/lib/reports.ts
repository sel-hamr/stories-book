// Reports from anyone, rate-limited per reporter. Three distinct reporters hide a Story until an
// Admin reviews it; one "my child without consent" hides it at once.
import { and, count, countDistinct, eq, gte, isNull, sql } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { publicReport, publicSeries } from "../../db/schema";
import { isOneOfReasons } from "./reasons";
import type { Library } from "./types";

/** Distinct open reporters that hide a Story automatically. */
export const REPORTS_TO_HIDE = 3;
/** A reporter files at most this many Reports per hour. */
export const REPORTS_PER_HOUR = 5;
const MAX_NOTE = 1000;
const HOUR_MS = 60 * 60_000;

export function createReports(
  { db, clock }: { db: Database; clock: Clock },
  isVisible: (seriesId: string) => Promise<boolean>,
) {
  const report: Library["report"] = async (seriesId, reason, note, reporter) => {
    if (!isOneOfReasons(reason) || typeof reporter !== "string" || !reporter) return "invalid";
    const cleanNote = typeof note === "string" ? note.trim().slice(0, MAX_NOTE) : "";
    if (!(await isVisible(seriesId))) return "not-found";
    const now = clock.now();
    return db.transaction(async (tx) => {
      // One Report per reporter at a time, so parallel requests can't slip past the limit.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`reports:${reporter}`}))`);
      const [recent] = await tx
        .select({ total: count() })
        .from(publicReport)
        .where(
          and(
            eq(publicReport.reporter, reporter),
            gte(publicReport.createdAt, new Date(now.getTime() - HOUR_MS)),
          ),
        );
      if ((recent?.total ?? 0) >= REPORTS_PER_HOUR) return "rate-limited";
      await tx
        .insert(publicReport)
        .values({ seriesId, reason, note: cleanNote, reporter, createdAt: now });
      const [open] = await tx
        .select({ reporters: countDistinct(publicReport.reporter) })
        .from(publicReport)
        .where(and(eq(publicReport.seriesId, seriesId), isNull(publicReport.resolvedAt)));
      if (reason === "no-consent" || (open?.reporters ?? 0) >= REPORTS_TO_HIDE) {
        await tx
          .update(publicSeries)
          .set({ hiddenAt: now, hiddenBy: "reports", hiddenReason: null })
          .where(and(eq(publicSeries.seriesId, seriesId), isNull(publicSeries.hiddenAt)));
      }
      return "received" as const;
    });
  };

  return { report };
}
