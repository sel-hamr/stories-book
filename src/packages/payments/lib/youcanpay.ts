import { createHmac, timingSafeEqual } from "node:crypto";
import type { Payments, PaymentWebhookEvent } from "./payments";

// YouCan Pay's API as its official SDKs use it (youcan-shop/youcan-payment-php-sdk and the
// TypeScript skuidma/ycp-sdk-ts): `POST {base}api/tokenize` (sandbox: `{base}sandbox/api/tokenize`)
// with the private key in the body returns a token, paid on the hosted `payment-form/<token>`.
// Webhooks are JSON `{ id, event_name, payload: { transaction, customer } }`, signed with
// HMAC-SHA256 of the body under the private key in `x-youcanpay-signature`.

export interface YouCanPayConfig {
  privateKey: string;
  /** Public origin of the app: YouCan Pay sends Parents back here. */
  appUrl: string;
  /** Sandbox (test) mode: payments go to youcanpay.com/sandbox. */
  sandbox?: boolean;
  /** Default https://youcanpay.com/. */
  baseUrl?: string;
  /** Injected in tests; the global fetch otherwise. */
  fetch?: typeof fetch;
}

const SIGNATURE_HEADER = "x-youcanpay-signature";
const EVENT_TYPES = {
  "transaction.paid": "payment.succeeded",
  "transaction.failed": "payment.failed",
} as const;

/**
 * One-off payments through YouCan Pay (card or CashPlus): a prepaid period or a Credit Pack. It
 * has no recurring billing, so nothing is ever charged again: a prepaid period is paid again by
 * the Parent.
 */
export function createYouCanPayPayments(config: YouCanPayConfig): Payments {
  const base = (config.baseUrl ?? "https://youcanpay.com/").replace(/\/?$/, "/");
  const site = `${base}${config.sandbox ? "sandbox/" : ""}`;
  const doFetch = config.fetch ?? fetch;

  return {
    async startCheckout(request) {
      const reference = `ycp_${crypto.randomUUID().replaceAll("-", "")}`;
      const back = new URL(request.returnUrl, config.appUrl).toString();
      const response = await doFetch(`${site}api/tokenize`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          pri_key: config.privateKey,
          order_id: reference,
          amount: request.amountMinor,
          currency: "MAD",
          customer_ip: request.customerIp ?? "0.0.0.0",
          success_url: back,
          error_url: back,
          metadata: { reference, item: request.item },
        }),
      });
      const answer = (await response.json().catch(() => ({}))) as {
        token?: { id?: unknown };
        message?: unknown;
      };
      const token = answer.token?.id;
      if (!response.ok || typeof token !== "string" || !token) {
        throw new Error(
          `YouCan Pay refused the payment: ${response.status} ${answer.message ?? ""}`,
        );
      }
      const lang = request.locale ?? "fr";
      return { reference, checkoutUrl: `${site}payment-form/${token}?lang=${lang}` };
    },

    async readWebhook(body, headers) {
      if (!verify(body, headers.get(SIGNATURE_HEADER) ?? "", config.privateKey)) return null;
      return eventOf(body);
    },

    chargeAgain() {
      return Promise.reject(new Error("YouCan Pay has no recurring billing: prepaid only."));
    },
  };
}

function verify(body: string, signature: string, privateKey: string): boolean {
  if (!privateKey || !signature) return false;
  const expected = createHmac("sha256", privateKey).update(body, "utf8").digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** The payment event in a verified webhook, or null for any other event or shape. */
function eventOf(body: string): PaymentWebhookEvent | null {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  const webhook = value as {
    id?: unknown;
    event_name?: unknown;
    payload?: { transaction?: { id?: unknown; order_id?: unknown; amount?: unknown } };
  };
  const type = EVENT_TYPES[webhook.event_name as keyof typeof EVENT_TYPES];
  const transaction = webhook.payload?.transaction;
  const amount = Number(transaction?.amount);
  const id = transaction?.id ?? webhook.id;
  const reference = transaction?.order_id;
  if (!type || typeof reference !== "string" || !Number.isInteger(amount)) return null;
  if (typeof id !== "string" || !id) return null;
  // A transaction is paid (or fails) once: its id is the event id, so redeliveries are duplicates.
  return { id: `youcanpay:${webhook.event_name}:${id}`, type, reference, amountMinor: amount };
}
