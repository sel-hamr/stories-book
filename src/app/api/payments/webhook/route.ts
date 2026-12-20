import { getCheckouts } from "../../../../packages/payments/server";

// Every provider (and the mock checkout page) posts here. Built on first request, so the app
// builds without payments env vars; with PAYMENTS_MODE=mock in production it refuses to start.
export function POST(request: Request) {
  return getCheckouts().handleWebhook(request);
}
