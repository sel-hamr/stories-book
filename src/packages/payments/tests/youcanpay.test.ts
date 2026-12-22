import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createYouCanPayPayments, youCanPayFromEnv } from "../index";

const KEY = "pri_test_key";
const APP = "https://app.test";

/**
 * YouCan Pay's tokenize endpoint as its official SDKs call it: the private key in the JSON body,
 * `{ token: { id } }` back, or `{ success: false, message }` with a 4xx.
 */
function createFakeYouCanPay() {
  const requests: { url: string; body: Record<string, unknown> }[] = [];
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    requests.push({ url: String(input), body });
    if (body.pri_key !== KEY) {
      return Response.json({ success: false, message: "invalid key" }, { status: 422 });
    }
    return Response.json({ token: { id: `tok-${requests.length}` } });
  };
  return { fetch: fetch as typeof globalThis.fetch, requests };
}

/** A webhook as YouCan Pay posts it: JSON, HMAC-SHA256 of the body in x-youcanpay-signature. */
function webhook(payload: object, key = KEY) {
  const body = JSON.stringify(payload);
  const signature = createHmac("sha256", key).update(body).digest("hex");
  return { body, headers: new Headers({ "x-youcanpay-signature": signature }) };
}

const paid = (orderId: string, amount: number | string, event = "transaction.paid") => ({
  id: "evt-1",
  event_name: event,
  sandbox: true,
  payload: {
    transaction: { id: "tx-42", order_id: orderId, amount, currency: "MAD", status: 1 },
    customer: { email: "amina@example.com" },
  },
});

describe("YouCan Pay adapter", () => {
  it("tokenizes the payment and sends the Parent to the hosted payment form", async () => {
    const youcan = createFakeYouCanPay();
    const payments = createYouCanPayPayments({
      privateKey: KEY,
      appUrl: APP,
      sandbox: true,
      fetch: youcan.fetch,
    });

    const session = await payments.startCheckout({
      accountId: "account-1",
      item: "credit-pack:pack-5:5",
      amountMinor: 5900,
      returnUrl: "/account?paid=1",
      locale: "ar",
      customerIp: "196.12.0.1",
    });

    expect(session.reference).toMatch(/^ycp_[0-9a-f]{32}$/);
    expect(session.checkoutUrl).toBe("https://youcanpay.com/sandbox/payment-form/tok-1?lang=ar");
    expect(youcan.requests).toEqual([
      {
        url: "https://youcanpay.com/sandbox/api/tokenize",
        body: {
          pri_key: KEY,
          order_id: session.reference,
          amount: 5900,
          currency: "MAD",
          customer_ip: "196.12.0.1",
          success_url: "https://app.test/account?paid=1",
          error_url: "https://app.test/account?paid=1",
          metadata: { reference: session.reference, item: "credit-pack:pack-5:5" },
        },
      },
    ]);
  });

  it("a refused tokenization fails the checkout", async () => {
    const payments = createYouCanPayPayments({
      privateKey: "wrong",
      appUrl: APP,
      fetch: createFakeYouCanPay().fetch,
    });
    const request = { accountId: "a", item: "x", amountMinor: 100, returnUrl: "/" };

    await expect(payments.startCheckout(request)).rejects.toThrow("YouCan Pay refused");
  });

  it("reads signed paid and failed webhooks; anything unsigned or unknown is refused", async () => {
    const payments = createYouCanPayPayments({ privateKey: KEY, appUrl: APP });
    const read = ({ body, headers }: ReturnType<typeof webhook>) =>
      payments.readWebhook(body, headers);

    expect(await read(webhook(paid("ycp_1", "5900")))).toEqual({
      id: "youcanpay:transaction.paid:tx-42",
      type: "payment.succeeded",
      reference: "ycp_1",
      amountMinor: 5900,
    });
    expect(await read(webhook(paid("ycp_1", 5900, "transaction.failed")))).toMatchObject({
      type: "payment.failed",
    });
    expect(await read(webhook(paid("ycp_1", 5900), "another-key"))).toBeNull();
    expect(await read(webhook(paid("ycp_1", 5900, "transaction.refunded")))).toBeNull();
    expect(await payments.readWebhook("{}", new Headers())).toBeNull();
  });

  it("has no recurring billing", async () => {
    const payments = createYouCanPayPayments({ privateKey: KEY, appUrl: APP });

    await expect(
      payments.chargeAgain({ reference: "r", chargeToken: null, amountMinor: 1 }),
    ).rejects.toThrow("no recurring billing");
  });

  it("is set up from YOUCANPAY_PRIVATE_KEY, the mock in mock mode, else not offered", async () => {
    const live = { YOUCANPAY_PRIVATE_KEY: KEY, BETTER_AUTH_URL: APP, NODE_ENV: "production" };
    expect(youCanPayFromEnv(live)).not.toBeNull();
    expect(youCanPayFromEnv({ NODE_ENV: "production" })).toBeNull();
    const mock = youCanPayFromEnv({ PAYMENTS_MODE: "mock", NODE_ENV: "development" });
    const session = await mock?.startCheckout({
      accountId: "a",
      item: "x",
      amountMinor: 1,
      returnUrl: "/",
    });
    expect(session?.checkoutUrl).toMatch(/^\/dev\/checkout\//);
  });
});
