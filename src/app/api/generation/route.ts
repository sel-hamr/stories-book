import { runUnfinishedGenerations } from "../../../packages/stories/server";
import { isCronRequest } from "../cron-auth";

// The sweep: resumes Stories still queued or whose runner stopped (a restart, a timeout). Call it
// from a cron with `Authorization: Bearer $CRON_SECRET`. Each Story resumes where it stopped.
export async function POST(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });
  const resumed = await runUnfinishedGenerations();
  return Response.json({ resumed });
}
