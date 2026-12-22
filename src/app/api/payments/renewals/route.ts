import { getCommerce } from "../../../../packages/payments/server";
import { isCronRequest } from "../../cron-auth";

// The renewal sweep: monthly Plan Credits, card renewals and their retries, downgrades at period
// end. Call it from a cron (hourly is plenty) with `Authorization: Bearer $CRON_SECRET`.
export async function POST(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });
  return Response.json(await getCommerce().runRenewals());
}
