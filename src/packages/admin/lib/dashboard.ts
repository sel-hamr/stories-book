import { and, count, gte, inArray, type SQL, sql } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { authUser, story } from "../../db/schema";

export type DashboardPeriod = "7d" | "30d" | "12m";
export const DASHBOARD_PERIODS: readonly DashboardPeriod[] = ["7d", "30d", "12m"];

/** A number over the period and its trend: one value per day (7d, 30d) or month (12m), oldest first. */
export interface Metric {
  total: number;
  trend: number[];
}

export interface DashboardNumbers {
  period: DashboardPeriod;
  since: Date;
  signUps: Metric;
  /** Stories whose generation finished ready. */
  storiesGenerated: Metric;
  /** Failed generations over finished ones, 0 to 1. */
  failureRate: Metric;
  /** AI cost of the generations that finished, ready or failed, in USD. */
  aiCostUsd: Metric;
}

const DAY_MS = 86_400_000;

interface Buckets {
  since: Date;
  size: number;
  /** SQL for the bucket index of a timestamp column. */
  index: (column: typeof authUser.createdAt | typeof story.finishedAt) => SQL<number>;
}

// Days are UTC days ending today; months are calendar months ending with the current one.
function bucketsOf(period: DashboardPeriod, now: Date): Buckets {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (period === "12m") {
    const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const start = since.getUTCFullYear() * 12 + since.getUTCMonth();
    return {
      since,
      size: 12,
      index: (column) =>
        sql<number>`((extract(year from ${column} at time zone 'UTC') * 12 + extract(month from ${column} at time zone 'UTC') - 1) - ${sql.raw(String(start))})::int`,
    };
  }
  const days = period === "7d" ? 7 : 30;
  const since = new Date(today - (days - 1) * DAY_MS);
  return {
    since,
    size: days,
    index: (column) =>
      sql<number>`floor((extract(epoch from ${column}) - ${sql.raw(String(since.getTime() / 1000))}) / 86400)::int`,
  };
}

function metric(size: number, rows: { bucket: number; value: number }[]): Metric {
  const trend = Array<number>(size).fill(0);
  for (const row of rows) {
    if (row.bucket >= 0 && row.bucket < size) trend[row.bucket] = Number(row.value);
  }
  return { total: trend.reduce((sum, value) => sum + value, 0), trend };
}

export async function dashboardNumbers(
  { db, clock }: { db: Database; clock: Clock },
  period: DashboardPeriod,
): Promise<DashboardNumbers> {
  const { since, size, index } = bucketsOf(period, clock.now());
  const signUpBucket = index(authUser.createdAt);
  const finishedBucket = index(story.finishedAt);
  const [signUps, finished] = await Promise.all([
    db
      .select({ bucket: signUpBucket, value: count() })
      .from(authUser)
      .where(gte(authUser.createdAt, since))
      .groupBy(signUpBucket),
    db
      .select({
        bucket: finishedBucket,
        status: story.status,
        stories: count(),
        cost: sql<number>`coalesce(sum(${story.costUsd}), 0)::float8`,
      })
      .from(story)
      .where(and(gte(story.finishedAt, since), inArray(story.status, ["ready", "failed"])))
      .groupBy(finishedBucket, story.status),
  ]);
  const of = (status: "ready" | "failed") =>
    finished
      .filter((row) => row.status === status)
      .map((row) => ({ bucket: row.bucket, value: row.stories }));
  const ready = metric(size, of("ready"));
  const failed = metric(size, of("failed"));
  const rate = (failures: number, readies: number) =>
    failures + readies === 0 ? 0 : failures / (failures + readies);
  const aiCostUsd = metric(
    size,
    finished.map((row) => ({ bucket: row.bucket, value: row.cost })),
  );
  return {
    period,
    since,
    signUps: metric(
      size,
      signUps.map((row) => ({ bucket: row.bucket, value: row.value })),
    ),
    storiesGenerated: ready,
    failureRate: {
      total: rate(failed.total, ready.total),
      trend: ready.trend.map((value, at) => rate(failed.trend[at] ?? 0, value)),
    },
    aiCostUsd,
  };
}
