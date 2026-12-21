import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import {
  type Checkouts,
  createCheckouts,
  createMockPayments,
  isMockCheckoutAction,
  type MockCheckoutAction,
  type MockPayments,
  type WebhookResult,
} from "../index";

const WEBHOOK_URL = "http://localhost:3000/api/payments/webhook";
const START = new Date("2026-03-01T10:00:00Z");
const proMonthly = {
  accountId: "account-1",
  item: "pro-monthly",
  amountMinor: 9900,
  returnUrl: "/billing",
};

describe("payments: mock checkout actions go through the real webhook handler", () => {
  let database: TestDatabase;
  let clock: FakeClock;
  let mock: MockPayments;
  let checkouts: Checkouts;

  beforeEach(async () => {
    database = await createTestDatabase();
    clock = createFakeClock(START);
    mock = createMockPayments({ webhookSecret: "whsec" });
    checkouts = createCheckouts({ db: database.db, payments: mock, clock });
  });

  afterEach(async () => {
    await database.close();
  });

  /** Presses a button on the mock checkout page: its webhook goes to the handler. */
  async function press(action: MockCheckoutAction, reference: string): Promise<WebhookResult> {
    const checkout = await checkouts.find(reference);
    if (!checkout) throw new Error(`No checkout ${reference}`);
    clock.advance({ minutes: 1 });
    return checkouts.handleWebhook(mock.webhookRequest(action, checkout, WEBHOOK_URL));
  }

  it("starting a checkout sends the Parent to the mock checkout page, pending", async () => {
    const { reference, checkoutUrl } = await checkouts.start(proMonthly);

    expect(checkoutUrl).toBe(`/dev/checkout/${reference}`);
    expect(await checkouts.find(reference)).toEqual({
      reference,
      ...proMonthly,
      method: "card",
      locale: "fr",
      status: "pending",
      chargeToken: null,
      createdAt: START,
      events: [],
    });
  });

  it("Pay success records a successful payment", async () => {
    const { reference } = await checkouts.start(proMonthly);
    expect(await press("pay-success", reference)).toEqual({ kind: "processed" });
    expect(await checkouts.find(reference)).toMatchObject({
      status: "paid",
      events: [{ type: "payment.succeeded", amountMinor: 9900 }],
    });
  });

  it("Pay fail records a failed payment", async () => {
    const { reference } = await checkouts.start(proMonthly);
    expect(await press("pay-fail", reference)).toEqual({ kind: "processed" });
    expect(await checkouts.find(reference)).toMatchObject({
      status: "failed",
      events: [{ type: "payment.failed", amountMinor: 9900 }],
    });
  });

  it("Trigger renewal and Renewal fail record renewals after the payment, oldest first", async () => {
    const { reference } = await checkouts.start(proMonthly);
    await press("pay-success", reference);
    await press("trigger-renewal", reference);
    await press("renewal-fail", reference);

    const checkout = await checkouts.find(reference);
    expect(checkout?.status).toBe("paid");
    expect(checkout?.events.map((event) => event.type)).toEqual([
      "payment.succeeded",
      "renewal.succeeded",
      "renewal.failed",
    ]);
    expect(checkout?.events.map((event) => event.receivedAt)).toEqual([
      new Date("2026-03-01T10:01:00Z"),
      new Date("2026-03-01T10:02:00Z"),
      new Date("2026-03-01T10:03:00Z"),
    ]);
  });

  it("a late payment failure does not undo a successful payment", async () => {
    const { reference } = await checkouts.start(proMonthly);
    await press("pay-success", reference);
    await press("pay-fail", reference);

    expect((await checkouts.find(reference))?.status).toBe("paid");
  });

  it("ignores a duplicate delivery of the same webhook", async () => {
    const { reference } = await checkouts.start(proMonthly);
    const checkout = await checkouts.find(reference);
    if (!checkout) throw new Error("checkout missing");
    const delivery = mock.webhookRequest("pay-success", checkout, WEBHOOK_URL);

    const first = await checkouts.handleWebhook(delivery.clone());
    const second = await checkouts.handleWebhook(delivery);

    expect(first).toEqual({ kind: "processed" });
    expect(second).toEqual({ kind: "duplicate" });
    expect((await checkouts.find(reference))?.events).toHaveLength(1);
  });

  it("rejects a webhook signed with another secret and records nothing", async () => {
    const { reference } = await checkouts.start(proMonthly);
    const checkout = await checkouts.find(reference);
    if (!checkout) throw new Error("checkout missing");
    const forger = createMockPayments({ webhookSecret: "not-the-secret" });

    const result = await checkouts.handleWebhook(
      forger.webhookRequest("pay-success", checkout, WEBHOOK_URL),
    );

    expect(result).toEqual({ kind: "invalid-signature" });
    expect(await checkouts.find(reference)).toMatchObject({ status: "pending", events: [] });
  });

  it("rejects a webhook about an unknown checkout", async () => {
    const result = await checkouts.handleWebhook(
      mock.webhookRequest(
        "pay-success",
        { reference: "mock_unknown", amountMinor: 9900 },
        WEBHOOK_URL,
      ),
    );

    expect(result).toEqual({ kind: "unknown-checkout" });
    expect(await checkouts.find("mock_unknown")).toBeNull();
  });

  it("recognises only the mock checkout buttons in a submitted form", () => {
    expect(isMockCheckoutAction("pay-success")).toBe(true);
    expect(isMockCheckoutAction("renewal-fail")).toBe(true);
    expect(isMockCheckoutAction("refund")).toBe(false);
    expect(isMockCheckoutAction(null)).toBe(false);
  });
});
