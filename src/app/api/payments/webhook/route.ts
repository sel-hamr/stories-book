import type { WebhookResult } from "../../../../packages/payments/index";
import { getCheckouts } from "../../../../packages/payments/server";

// 2xx tells the provider to stop retrying: a duplicate is fine. Every rejection is a 4xx so it
// shows up in the provider's delivery log; nothing was recorded for it.
const STATUS: Record<WebhookResult["kind"], number> = {
  processed: 200,
  duplicate: 200,
  "invalid-signature": 401,
  "unknown-checkout": 404,
  "amount-mismatch": 422,
  "renewal-before-payment": 409,
};

// Every provider (and the mock checkout page) posts here. Built on first request, so the app
// builds without payments env vars; with PAYMENTS_MODE=mock in production it refuses to start.
export async function POST(request: Request) {
  const result = await getCheckouts().handleWebhook(request);
  return Response.json(result, { status: STATUS[result.kind] });
}
