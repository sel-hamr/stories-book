import { createHmac, timingSafeEqual } from "node:crypto";
import { type PaymentWebhookEvent, parseWebhookEvent } from "./payments";

/** Header carrying the signature of our signed-JSON webhooks (mock and fake providers). */
const WEBHOOK_SIGNATURE_HEADER = "x-payments-signature";

/** Hex HMAC-SHA256 of the raw webhook body with the shared secret. */
function signWebhookBody(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

/** True when the signature is the HMAC-SHA256 of the raw body with the secret. */
function verifyWebhookSignature(body: string, signature: string, secret: string): boolean {
  if (secret.length === 0) return false;
  const expected = Buffer.from(signWebhookBody(body, secret), "hex");
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** A signed-JSON webhook delivery, as the mock and fake providers post it. */
export interface SignedWebhook {
  /** Raw JSON body of a PaymentWebhookEvent. */
  body: string;
  headers: Headers;
}

/** Signs an event the way the webhook route verifies it. */
export function signedEvent(event: PaymentWebhookEvent, secret: string): SignedWebhook {
  const body = JSON.stringify(event);
  const headers = new Headers({
    "content-type": "application/json",
    [WEBHOOK_SIGNATURE_HEADER]: signWebhookBody(body, secret),
  });
  return { body, headers };
}

/** Reads a signed-JSON webhook: the event when the signature header matches the body, else null. */
export function readSignedWebhook(
  body: string,
  headers: Headers,
  secret: string,
): PaymentWebhookEvent | null {
  const signature = headers.get(WEBHOOK_SIGNATURE_HEADER) ?? "";
  return verifyWebhookSignature(body, signature, secret) ? parseWebhookEvent(body) : null;
}
