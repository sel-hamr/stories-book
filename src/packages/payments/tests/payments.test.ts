import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { type Checkouts, createCheckouts, paymentsFromEnv } from "../index";
import { createFakePayments, type FakePayments, type SignedWebhook } from "../testing";

const WEBHOOK_URL = "https://app.test/api/payments/webhook";
const proMonthly = {
  accountId: "account-1",
  item: "pro-monthly",
  amountMinor: 9900,
  returnUrl: "https://app.test/billing",
};

function post({ body, headers }: SignedWebhook): Request {
  return new Request(WEBHOOK_URL, { method: "POST", headers, body });
}

describe("payments: the webhook handler checks each delivery against its checkout", () => {
  let database: TestDatabase;
  let payments: FakePayments;
  let checkouts: Checkouts;

  beforeEach(async () => {
    database = await createTestDatabase();
    payments = createFakePayments({ webhookSecret: "whsec" });
    checkouts = createCheckouts({
      db: database.db,
      payments,
      clock: createFakeClock(new Date("2026-03-01T10:00:00Z")),
    });
  });

  afterEach(async () => {
    await database.close();
  });

  it("rejects a tampered webhook and records nothing", async () => {
    const { reference } = await checkouts.start(proMonthly);
    const delivery = payments.webhook("payment.succeeded", reference);
    const tampered = { ...delivery, body: delivery.body.replace("9900", "1") };

    expect(await checkouts.handleWebhook(post(tampered))).toEqual({ kind: "invalid-signature" });
    expect(await checkouts.find(reference)).toMatchObject({ status: "pending", events: [] });
  });

  it("rejects a payment whose amount is not the checkout's and records nothing", async () => {
    const { reference } = await checkouts.start(proMonthly);
    const delivery = payments.webhook("payment.succeeded", reference, { amountMinor: 100 });

    expect(await checkouts.handleWebhook(post(delivery))).toEqual({
      kind: "amount-mismatch",
      expectedMinor: 9900,
      receivedMinor: 100,
    });
    expect(await checkouts.find(reference)).toMatchObject({ status: "pending", events: [] });
  });

  it("rejects a renewal for a checkout that is not paid and records nothing", async () => {
    const { reference } = await checkouts.start(proMonthly);

    for (const type of ["renewal.succeeded", "renewal.failed"] as const) {
      const result = await checkouts.handleWebhook(post(payments.webhook(type, reference)));
      expect(result).toEqual({ kind: "renewal-before-payment" });
    }
    await checkouts.handleWebhook(post(payments.webhook("payment.failed", reference)));
    const afterFailure = await checkouts.handleWebhook(
      post(payments.webhook("renewal.succeeded", reference)),
    );

    expect(afterFailure).toEqual({ kind: "renewal-before-payment" });
    expect((await checkouts.find(reference))?.events.map((event) => event.type)).toEqual([
      "payment.failed",
    ]);
  });

  it("accepts a renewal once the checkout is paid", async () => {
    const { reference } = await checkouts.start(proMonthly);
    await checkouts.handleWebhook(post(payments.webhook("payment.succeeded", reference)));

    const result = await checkouts.handleWebhook(
      post(payments.webhook("renewal.succeeded", reference)),
    );

    expect(result).toEqual({ kind: "processed" });
    expect((await checkouts.find(reference))?.events).toHaveLength(2);
  });

  it("without a provider configured, refuses checkouts and every webhook", async () => {
    const production = createCheckouts({
      db: database.db,
      payments: paymentsFromEnv({ NODE_ENV: "production" }),
      clock: createFakeClock(new Date("2026-03-01T10:00:00Z")),
    });
    const { reference } = await checkouts.start(proMonthly);

    await expect(production.start(proMonthly)).rejects.toThrow();
    expect(
      await production.handleWebhook(post(payments.webhook("payment.succeeded", reference))),
    ).toEqual({ kind: "invalid-signature" });
  });
});
