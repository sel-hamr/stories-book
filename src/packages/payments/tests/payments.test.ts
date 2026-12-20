import { describe, expect, it } from "vitest";
import { notConfiguredPayments, verifyWebhookSignature } from "../index";
import { createFakePayments } from "../testing";

const checkout = {
  accountId: "account-1",
  item: "pro-monthly",
  amountMinor: 9900,
  returnUrl: "https://app.test/billing",
};

describe("payments adapter", () => {
  it("production refuses checkouts until a provider is built", async () => {
    await expect(notConfiguredPayments.startCheckout(checkout)).rejects.toThrow("ticket #20");
  });

  it("the fake emits signed webhooks for a started checkout", async () => {
    const payments = createFakePayments({ webhookSecret: "whsec" });
    const session = await payments.startCheckout(checkout);

    const success = payments.webhook("payment.succeeded", session.reference);
    const renewal = payments.webhook("renewal.failed", session.reference);

    expect(verifyWebhookSignature(success.body, success.signature, "whsec")).toBe(true);
    expect(JSON.parse(success.body)).toMatchObject({
      type: "payment.succeeded",
      reference: session.reference,
      amountMinor: 9900,
    });
    expect(JSON.parse(renewal.body).id).not.toBe(JSON.parse(success.body).id);
    expect(payments.checkouts).toEqual([{ ...checkout, ...session }]);
  });

  it("rejects webhooks signed with another secret or tampered with", async () => {
    const payments = createFakePayments({ webhookSecret: "whsec" });
    const { reference } = await payments.startCheckout(checkout);
    const { body, signature } = payments.webhook("payment.failed", reference);

    expect(verifyWebhookSignature(body, signature, "other")).toBe(false);
    expect(verifyWebhookSignature(body.replace("9900", "1"), signature, "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, "not-hex", "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, signature, "")).toBe(false);
  });
});
