import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPlans } from "../../billing/index";
import { createCommerce } from "../index";
import { type CommerceWorld, createCommerceWorld, PARENT_EMAIL } from "./commerce-world";

const PDF = new TextEncoder().encode("%PDF-1.7\n receipt");
const options = (method: "transfer" | "youcanpay") => ({
  returnUrl: "/account",
  locale: "en" as const,
  method,
});

describe("prepaid periods: reminder 7 days before expiry, Free at expiry if unpaid", () => {
  let world: CommerceWorld;

  beforeEach(async () => {
    world = await createCommerceWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  /** Pro monthly paid by a validated bank transfer, from 2026-01-15 10:00 to 2026-02-15 10:00. */
  async function proByTransfer(): Promise<void> {
    const { commerce, accountId } = world;
    const started = await commerce.buyPro(accountId, "monthly", options("transfer"));
    if (started.kind !== "checkout") throw new Error("no transfer");
    await commerce.transfers.submitReceipt(accountId, started.session.reference, { file: PDF });
    await commerce.transfers.validate(started.session.reference);
  }

  it("7 days before expiry the Parent gets the RIB, a new reference and the upload link, once", async () => {
    const { commerce, accountId, clock, email } = world;
    await proByTransfer();
    const before = email.sentTo(PARENT_EMAIL).length;

    clock.set(new Date("2026-02-08T09:59:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ reminded: 0, charged: 0 });
    clock.set(new Date("2026-02-08T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ reminded: 1, charged: 0 });
    expect(await commerce.runRenewals()).toMatchObject({ reminded: 0 });

    const sent = email.sentTo(PARENT_EMAIL).slice(before);
    expect(sent).toHaveLength(1);
    const [next] = await commerce.transfers.ofAccount(accountId, 1);
    expect(next).toMatchObject({ status: "awaiting-receipt", amountMinor: 9900 });
    expect(sent[0]?.subject).toBe("Your Pro Plan ends on February 15, 2026");
    expect(sent[0]?.text).toContain("RIB 007 780 0001234567890123 45");
    expect(sent[0]?.text).toContain(next?.reference);
    expect(sent[0]?.text).toContain(`https://app.test/account/transfer/${next?.reference}`);
    // Never charged: a prepaid period has nothing to charge.
    expect(world.payments.charges).toEqual([]);
  });

  it("unpaid at expiry, the Account goes back to Free, Pack Credits kept", async () => {
    const { commerce, billing, accountId, clock, email } = world;
    await proByTransfer();
    await world.buyPack();

    clock.set(new Date("2026-02-15T09:59:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 0 });
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");

    clock.set(new Date("2026-02-15T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 1 });

    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await billing.balance(accountId)).toEqual({ plan: 0, pack: 5, total: 5 });
    expect(await commerce.subscription(accountId)).toBeNull();
    expect(email.sentTo(PARENT_EMAIL).at(-1)?.text).toContain("prepaid period ended");
  });

  it("the reminder's transfer, once validated, adds the next period with its Plan Credits", async () => {
    const { commerce, billing, accountId, clock } = world;
    await proByTransfer();
    clock.set(new Date("2026-02-09T10:00:00Z"));
    await commerce.runRenewals();
    const [next] = await commerce.transfers.ofAccount(accountId, 1);
    if (!next) throw new Error("no reminder transfer");
    await commerce.transfers.submitReceipt(accountId, next.reference, { file: PDF });
    await commerce.transfers.validate(next.reference);
    await billing.spend(accountId, 8, "stories");

    expect((await commerce.subscription(accountId))?.paidUntil).toEqual(
      new Date("2026-03-15T10:00:00Z"),
    );
    clock.set(new Date("2026-02-15T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 0, creditsReset: 1 });
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
    // The next period gets its own reminder.
    clock.set(new Date("2026-03-08T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ reminded: 1 });
  });

  it("a renewal transfer validated after expiry starts on the Pro Plan Version now on sale", async () => {
    const { commerce, billing, accountId, clock, database } = world;
    await proByTransfer();
    clock.set(new Date("2026-02-08T10:00:00Z"));
    await commerce.runRenewals();
    const [next] = await commerce.transfers.ofAccount(accountId, 1);
    if (!next) throw new Error("no reminder transfer");
    await commerce.transfers.submitReceipt(accountId, next.reference, { file: PDF });
    // Pro changes while the receipt waits: more Credits, same price. Then the period ends.
    const plans = createPlans({ db: database.db, clock });
    await plans.saveDraft("pro", { monthlyCredits: 10 });
    await plans.publish("pro");
    clock.set(new Date("2026-02-15T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 1 });

    clock.set(new Date("2026-02-16T10:00:00Z"));
    expect(await commerce.transfers.validate(next.reference)).toEqual({ kind: "done" });

    const pro = await billing.publishedVersion("pro");
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect(await billing.balance(accountId)).toEqual({ plan: 10, pack: 0, total: 10 });
    expect(await commerce.subscription(accountId)).toMatchObject({
      planVersionId: pro.id,
      amountMinor: 9900,
      paidUntil: new Date("2026-03-16T10:00:00Z"),
    });
  });

  it("a dearer Pro published since never applies to a period paid at the old price", async () => {
    const { commerce, accountId, clock, database } = world;
    const started = await commerce.buyPro(accountId, "monthly", options("transfer"));
    if (started.kind !== "checkout") throw new Error("no transfer");
    const paidFor = (await world.billing.publishedVersion("pro")).id;
    await commerce.transfers.submitReceipt(accountId, started.session.reference, { file: PDF });
    const plans = createPlans({ db: database.db, clock });
    await plans.saveDraft("pro", { priceMonthlyMinor: 12900 });
    await plans.publish("pro");

    await commerce.transfers.validate(started.session.reference);

    expect(await commerce.subscription(accountId)).toMatchObject({
      planVersionId: paidFor,
      amountMinor: 9900,
    });
  });

  it("YouCan Pay makes a prepaid period too, paid again online to renew it", async () => {
    const { commerce, billing, accountId, clock, youcanpay, payments } = world;
    const pay = async (period: "monthly" | "yearly") => {
      const started = await commerce.buyPro(accountId, period, options("youcanpay"));
      if (started.kind !== "checkout") throw new Error(`no checkout: ${started.kind}`);
      const { body, headers } = youcanpay.webhook("payment.succeeded", started.session.reference);
      const request = new Request("https://app.test/api/payments/youcanpay", {
        method: "POST",
        headers,
        body,
      });
      return commerce.handleWebhook(request, "youcanpay");
    };

    expect(await pay("monthly")).toEqual({ kind: "processed" });
    expect(await commerce.subscription(accountId)).toMatchObject({
      method: "youcanpay",
      prepaid: true,
    });
    expect(payments.checkouts).toEqual([]);

    clock.set(new Date("2026-02-10T10:00:00Z"));
    await commerce.runRenewals();
    expect(await pay("yearly")).toEqual({ kind: "processed" });
    expect((await commerce.subscription(accountId))?.paidUntil).toEqual(
      new Date("2027-02-15T10:00:00Z"),
    );
    clock.set(new Date("2026-02-15T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 0, charged: 0 });
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect((await commerce.dashboard(new Date(0))).revenueMinorByMethod).toEqual({
      card: 0,
      youcanpay: 9900 + 99000,
      transfer: 0,
    });
  });

  it("a webhook is only trusted from the provider the checkout was paid with", async () => {
    const { commerce, accountId, youcanpay, payments } = world;
    const started = await commerce.buyCreditPack(accountId, "pack-5", options("youcanpay"));
    if (started.kind !== "checkout") throw new Error("no checkout");
    const { reference } = started.session;
    const { body, headers } = youcanpay.webhook("payment.succeeded", reference);
    const post = (path: string, method?: "card" | "youcanpay") =>
      commerce.handleWebhook(
        new Request(`https://app.test${path}`, { method: "POST", headers, body }),
        method,
      );

    // Signed by YouCan Pay but posted to the card route: the card provider rejects the signature.
    expect(await post("/api/payments/webhook")).toEqual({ kind: "invalid-signature" });
    expect(payments.checkouts).toEqual([]);
    expect(await post("/api/payments/youcanpay", "youcanpay")).toEqual({ kind: "processed" });
  });

  it("a method that is not set up is unavailable", async () => {
    const { database, payments, storage, clock, email, accountId } = world;
    const cardOnly = createCommerce({
      db: database.db,
      payments,
      storage,
      clock,
      email,
      appUrl: "https://app.test",
    });

    expect(cardOnly.methods).toEqual(["card"]);
    expect(cardOnly.bank).toBeNull();
    expect(await cardOnly.buyPro(accountId, "monthly", options("transfer"))).toEqual({
      kind: "unavailable",
    });
    expect(await cardOnly.buyCreditPack(accountId, "pack-5", options("youcanpay"))).toEqual({
      kind: "unavailable",
    });
  });
});
