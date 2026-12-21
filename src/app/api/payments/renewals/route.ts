import { timingSafeEqual } from "node:crypto";
import { getCommerce } from "../../../../packages/payments/server";

// The renewal sweep: monthly Plan Credits, card renewals and their retries, downgrades at period
// end. Call it from a cron (hourly is plenty) with `Authorization: Bearer $CRON_SECRET`.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const givenBytes = Buffer.from(given);
  const expectedBytes = Buffer.from(expected);
  const allowed =
    !!secret &&
    givenBytes.length === expectedBytes.length &&
    timingSafeEqual(givenBytes, expectedBytes);
  if (!allowed) return new Response(null, { status: 401 });
  return Response.json(await getCommerce().runRenewals());
}
