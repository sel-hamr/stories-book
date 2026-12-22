import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBilling } from "../../billing/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail } from "../../email/testing";
import { createFakeStorage } from "../../storage/testing";
import { type Commerce, createCommerce, createPayzonePayments, paymentsFromEnv } from "../index";

const BASE = "https://paiement.payzone.test";
const APP = "https://app.test";
const AUTH = `Basic ${Buffer.from("123456:secret").toString("base64")}`;

interface Payment {
  orderID: string;
  amount: number;
  merchantToken: string;
  transactions: { transactionID: string; operation: string; resultCode: string; amount: number }[];
}

/**
 * Payzone's Payment Page API as documented on developers.payzone.ma: prepare returns the
 * customer and merchant tokens, status is read with the merchant token, rebill charges again.
 */
function createFakePayzone() {
  const payments = new Map<string, Payment>();
  const requests: { method: string; path: string; body: unknown }[] = [];
  let rebillCode = "000";
  let next = 1000;
  const json = (value: unknown, status = 200) => Response.json(value, { status });
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    requests.push({ method, path: url.pathname, body });
    if (new Headers(init?.headers).get("authorization") !== AUTH) return json({ code: "401" }, 401);
    if (method === "POST" && url.pathname === "/payment/prepare") {
      const token = `mt${next++}`;
      payments.set(token, {
        orderID: body.orderID,
        amount: body.amount,
        merchantToken: token,
        transactions: [],
      });
      return json({
        code: "200",
        message: "ok",
        customerToken: `ct-${token}`,
        merchantToken: token,
      });
    }
    const status = url.pathname.match(/^\/payment\/([^/]+)\/status$/);
    if (method === "GET" && status) {
      const payment = payments.get(status[1] ?? "");
      return payment ? json({ status: "Authorized", ...payment }) : json({ code: "404" }, 404);
    }
    const rebill = url.pathname.match(/^\/transaction\/([^/]+)\/rebill$/);
    if (method === "POST" && rebill) {
      return json({
        code: rebillCode,
        message: "",
        transactionID: String(next++),
        operation: "rebill",
      });
    }
    return json({ code: "404" }, 404);
  };
  return {
    fetch: fetch as typeof globalThis.fetch,
    requests,
    /** The shopper pays (or is declined) on the hosted page; returns the callback Payzone posts. */
    pay(merchantToken: string, resultCode = "000"): Request {
      const payment = payments.get(merchantToken);
      if (!payment) throw new Error("unknown payment");
      payment.transactions.push({
        transactionID: String(next++),
        operation: "sale",
        resultCode,
        amount: payment.amount,
      });
      return new Request(`${APP}/api/payments/webhook`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ merchantToken, status: "Authorized", orderID: "forged", amount: 1 }),
      });
    },
    declineRebills() {
      rebillCode = "051";
    },
  };
}

describe("payzone: card payments through Payzone's hosted payment page", () => {
  let database: TestDatabase;
  let payzone: ReturnType<typeof createFakePayzone>;
  let commerce: Commerce;
  let accountId: string;
  let clock: FakeClock;
  const options = { returnUrl: "/account", locale: "fr" as const };

  beforeEach(async () => {
    database = await createTestDatabase();
    clock = createFakeClock(new Date("2026-01-15T10:00:00Z"));
    payzone = createFakePayzone();
    const payments = createPayzonePayments({
      originator: "123456",
      password: "secret",
      appUrl: APP,
      baseUrl: BASE,
      fetch: payzone.fetch,
    });
    commerce = createCommerce({
      db: database.db,
      payments,
      clock,
      email: createFakeEmail(),
      storage: createFakeStorage(),
      appUrl: APP,
    });
    accountId = crypto.randomUUID();
    await database.db.insert(authUser).values({ id: accountId, name: "Amina", email: "a@b.c" });
    await createBilling({ db: database.db, clock }).enroll(accountId);
  });

  afterEach(async () => {
    await database.close();
  });

  async function startPro() {
    const started = await commerce.buyPro(accountId, "monthly", options);
    if (started.kind !== "checkout") throw new Error("no checkout");
    const prepare = payzone.requests.at(-1);
    return { session: started.session, merchantToken: `mt${1000}`, prepare };
  }

  it("prepares a MAD card payment and sends the Parent to the hosted page", async () => {
    const { session, prepare } = await startPro();

    expect(session.checkoutUrl).toBe(`${BASE}/payment/ct-mt1000`);
    expect(prepare).toMatchObject({
      method: "POST",
      path: "/payment/prepare",
      body: {
        orderID: session.reference,
        currency: "MAD",
        amount: 9900,
        paymentMethod: "CreditCard",
        ctrlCallbackURL: `${APP}/api/payments/webhook`,
      },
    });
  });

  it("a callback is trusted only through the status Payzone gives for its merchant token", async () => {
    const { merchantToken } = await startPro();
    const billing = createBilling({ db: database.db, clock });

    const forged = new Request(`${APP}/api/payments/webhook`, {
      method: "POST",
      body: JSON.stringify({ merchantToken: "made-up", status: "Authorized" }),
    });
    expect(await commerce.handleWebhook(forged)).toEqual({ kind: "invalid-signature" });

    expect(await commerce.handleWebhook(payzone.pay(merchantToken))).toEqual({ kind: "processed" });
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
  });

  it("a declined card records a failed payment and grants nothing", async () => {
    const { session, merchantToken } = await startPro();

    await commerce.handleWebhook(payzone.pay(merchantToken, "051"));

    expect(await commerce.checkouts.find(session.reference)).toMatchObject({ status: "failed" });
  });

  it("renewals rebill the first transaction; a decline counts as a failed renewal", async () => {
    const { session, merchantToken } = await startPro();
    await commerce.handleWebhook(payzone.pay(merchantToken));
    const firstTransaction = String(1001);

    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();
    expect(payzone.requests.at(-1)).toMatchObject({
      method: "POST",
      path: `/transaction/${firstTransaction}/rebill`,
      body: { amount: 9900 },
    });
    expect((await commerce.subscription(accountId))?.paidUntil).toEqual(
      new Date("2026-03-15T10:00:00Z"),
    );

    payzone.declineRebills();
    clock.set(new Date("2026-03-15T10:00:00Z"));
    await commerce.runRenewals();
    expect((await commerce.subscription(accountId))?.renewal).toMatchObject({ failures: 1 });
    expect((await commerce.checkouts.find(session.reference))?.events.map((e) => e.type)).toEqual([
      "payment.succeeded",
      "renewal.succeeded",
      "renewal.failed",
    ]);
  });

  it("is the provider when its credentials are set", async () => {
    const env = {
      NODE_ENV: "production",
      PAYZONE_ORIGINATOR: "123456",
      PAYZONE_PASSWORD: "secret",
      BETTER_AUTH_URL: APP,
    };
    // Payzone's rebill needs the first transaction: refusing without it shows Payzone was picked
    // (the mock answers null, and no provider rejects with "No payment provider").
    await expect(
      paymentsFromEnv(env).chargeAgain({ reference: "r", chargeToken: null, amountMinor: 9900 }),
    ).rejects.toThrow("No Payzone transaction to rebill");
    expect(() => paymentsFromEnv({ ...env, BETTER_AUTH_URL: "" })).toThrow("BETTER_AUTH_URL");
  });
});
