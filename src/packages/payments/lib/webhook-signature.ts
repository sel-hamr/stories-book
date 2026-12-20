import { createHmac, timingSafeEqual } from "node:crypto";

/** Hex HMAC-SHA256 of the raw webhook body with the shared secret. */
export function signWebhookBody(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

/** True when the signature is the HMAC-SHA256 of the raw body with the secret. */
export function verifyWebhookSignature(body: string, signature: string, secret: string): boolean {
  if (secret.length === 0) return false;
  const expected = Buffer.from(signWebhookBody(body, secret), "hex");
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
