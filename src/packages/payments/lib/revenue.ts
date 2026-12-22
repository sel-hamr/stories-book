import { and, eq, gte, inArray, sql } from "drizzle-orm";
import type { Database } from "../../db/index";
import { paymentCheckout, paymentEvent } from "../../db/schema";
import { PAYMENT_METHODS, type PaymentMethod } from "./payments";

/** Money received since `since` (first payments and renewals), MAD centimes, by payment method. */
export async function revenueSince(
  db: Database,
  since: Date,
): Promise<Record<PaymentMethod, number>> {
  const rows = await db
    .select({
      method: paymentCheckout.method,
      total: sql<number>`coalesce(sum(${paymentEvent.amountMinor}), 0)::int`,
    })
    .from(paymentEvent)
    .innerJoin(paymentCheckout, eq(paymentCheckout.reference, paymentEvent.reference))
    .where(
      and(
        inArray(paymentEvent.type, ["payment.succeeded", "renewal.succeeded"]),
        gte(paymentEvent.receivedAt, since),
      ),
    )
    .groupBy(paymentCheckout.method);
  const totals = Object.fromEntries(PAYMENT_METHODS.map((method) => [method, 0]));
  for (const row of rows) totals[row.method] = row.total;
  return totals as Record<PaymentMethod, number>;
}
