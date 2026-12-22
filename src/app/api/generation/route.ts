import { runUnfinishedNarrations } from "../../../packages/rendering/server";
import { runUnfinishedGenerations } from "../../../packages/stories/server";
import { isCronRequest } from "../cron-auth";

// The sweep: resumes Stories still queued or whose runner stopped (a restart, a timeout), then
// narrations the same way. Call it from a cron with `Authorization: Bearer $CRON_SECRET`. Each
// resumes where it stopped.
export async function POST(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });
  const resumed = await runUnfinishedGenerations();
  const narrations = await runUnfinishedNarrations();
  return Response.json({ resumed, narrations });
}
