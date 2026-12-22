import { getAdmin } from "../../../../packages/admin/server";
import { isCronRequest } from "../../cron-auth";

// The admin sweep: applies scheduled Plan Version migrations whose 30-day notice has run out.
// Call it from a cron with `Authorization: Bearer $CRON_SECRET`.
export async function POST(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });
  return Response.json(await getAdmin().runDue());
}
