import { timingSafeEqual } from "node:crypto";
import { getAdmin } from "../../../../packages/admin/server";

// The admin sweep: applies scheduled Plan Version migrations whose 30-day notice has run out.
// Call it from a cron with `Authorization: Bearer $CRON_SECRET`.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  const allowed = !!secret && given.length === expected.length && timingSafeEqual(given, expected);
  if (!allowed) return new Response(null, { status: 401 });
  return Response.json(await getAdmin().runDue());
}
