import { timingSafeEqual } from "node:crypto";
import { runUnfinishedGenerations } from "../../../packages/stories/server";

// The sweep: resumes Stories still queued or whose runner stopped (a restart, a timeout). Call it
// from a cron with `Authorization: Bearer $CRON_SECRET`. Each Story resumes where it stopped.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const allowed =
    !!secret &&
    given.length === expected.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!allowed) return new Response(null, { status: 401 });
  const resumed = await runUnfinishedGenerations();
  return Response.json({ resumed });
}
