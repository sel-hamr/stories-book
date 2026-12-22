import type { WebhookResult } from "../../../../packages/payments/index";
import { getCommerce } from "../../../../packages/payments/server";

// As the card webhook route: 2xx stops the provider's retries, every rejection is a 4xx.
const STATUS: Record<WebhookResult["kind"], number> = {
  processed: 200,
  duplicate: 200,
  "invalid-signature": 401,
  "unknown-checkout": 404,
  "amount-mismatch": 422,
  "renewal-before-payment": 409,
};

// YouCan Pay posts its webhooks here (set this URL in the YouCan Pay dashboard). Each one is
// verified with YOUCANPAY_PRIVATE_KEY and applies only to a checkout paid with YouCan Pay.
export async function POST(request: Request) {
  const result = await getCommerce().handleWebhook(request, "youcanpay");
  return Response.json(result, { status: STATUS[result.kind] });
}
