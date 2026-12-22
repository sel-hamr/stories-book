import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type CommerceWorld, createCommerceWorld, PARENT_EMAIL } from "./commerce-world";

describe("commerce: Pro and Credit Packs by card", () => {
  let world: CommerceWorld;

  beforeEach(async () => {
    world = await createCommerceWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a paid Pro checkout upgrades at once with 8 Plan Credits", async () => {
    const { commerce, billing, accountId, payments } = world;

    await world.goPro("monthly");

    expect(payments.checkouts[0]).toMatchObject({ amountMinor: 9900 });
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
    expect(await commerce.subscription(accountId)).toMatchObject({
      period: "monthly",
      paidUntil: new Date("2026-02-15T10:00:00Z"),
      cancelAtPeriodEnd: false,
      renewal: null,
    });
  });

  it("the yearly price is 990 MAD", async () => {
    await world.goPro("yearly");

    expect(world.payments.checkouts[0]).toMatchObject({ amountMinor: 99000 });
    expect((await world.commerce.subscription(world.accountId))?.paidUntil).toEqual(
      new Date("2027-01-15T10:00:00Z"),
    );
  });

  it("nothing is granted before the payment succeeds, nor after it fails", async () => {
    const { commerce, billing, accountId, payments } = world;
    const started = await commerce.buyPro(accountId, "monthly", {
      returnUrl: "/account",
      locale: "en",
    });
    if (started.kind !== "checkout") throw new Error("no checkout");
    expect((await billing.entitlements(accountId)).plan.id).toBe("free");

    await world.post(payments.webhook("payment.failed", started.session.reference));

    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 0, total: 2 });
  });

  it("replaying a webhook changes nothing", async () => {
    const { payments, billing, accountId } = world;
    const started = await world.commerce.buyCreditPack(accountId, "pack-5", {
      returnUrl: "/account",
      locale: "en",
    });
    if (started.kind !== "checkout") throw new Error("no checkout");
    const delivery = payments.webhook("payment.succeeded", started.session.reference);

    expect(await world.post(delivery)).toEqual({ kind: "processed" });
    expect(await world.post(delivery)).toEqual({ kind: "duplicate" });
    // A second success for the same checkout (another delivery id) grants nothing either.
    await world.post(payments.webhook("payment.succeeded", started.session.reference));

    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 5, total: 7 });
  });

  it("a Credit Pack adds 5 Pack Credits", async () => {
    await world.buyPack();

    expect(world.payments.checkouts[0]).toMatchObject({ amountMinor: 5900 });
    expect(await world.billing.balance(world.accountId)).toEqual({ plan: 2, pack: 5, total: 7 });
  });

  it("refuses a second Pro checkout while subscribed", async () => {
    await world.goPro();

    const again = await world.commerce.buyPro(world.accountId, "yearly", {
      returnUrl: "/account",
      locale: "en",
    });

    expect(again).toEqual({ kind: "already-subscribed" });
  });

  it("Plan Credits reset monthly on the billing date and never roll over", async () => {
    const { commerce, billing, accountId, clock } = world;
    await world.goPro("yearly");
    await billing.spend(accountId, 3, "story");

    clock.set(new Date("2026-02-15T09:59:00Z"));
    await commerce.runRenewals();
    expect(await billing.balance(accountId)).toEqual({ plan: 5, pack: 0, total: 5 });

    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();
    await commerce.runRenewals();
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
  });

  it("a paid monthly renewal starts the next month with fresh Plan Credits, Pack Credits kept", async () => {
    const { commerce, billing, accountId, clock, payments } = world;
    await world.goPro();
    await world.buyPack();
    await billing.spend(accountId, 10, "stories");

    clock.set(new Date("2026-02-15T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ charged: 1 });
    expect(payments.charges).toEqual([
      {
        reference: expect.any(String),
        chargeToken: expect.stringMatching(/^card-/),
        amountMinor: 9900,
      },
    ]);
    await world.answerCharge("renewal.succeeded");

    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 3, total: 11 });
    expect((await commerce.subscription(accountId))?.paidUntil).toEqual(
      new Date("2026-03-15T10:00:00Z"),
    );
    expect(await commerce.runRenewals()).toMatchObject({
      creditsReset: 0,
      charged: 0,
      downgraded: 0,
    });
  });

  it("a failing card is retried 3 times with an email each, then Free after 7 days, Pack Credits kept", async () => {
    const { commerce, billing, children, accountId, clock, payments, email } = world;
    await world.goPro();
    await world.buyPack();
    for (const firstName of ["Adam", "Yasmine"]) {
      await children.create(accountId, { firstName, birthDate: "2020-04-12", preferences: "" });
      clock.advance({ minutes: 1 });
    }

    // Billing date, then the 3 retries on days 2, 4 and 6 of the grace period.
    for (const day of ["2026-02-15", "2026-02-17", "2026-02-19", "2026-02-21"]) {
      clock.set(new Date(`${day}T10:00:00Z`));
      await commerce.runRenewals();
      await commerce.runRenewals();
      await world.answerCharge("renewal.failed");
      expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    }
    expect(payments.charges).toHaveLength(4);
    const renewalEmails = email.sentTo(PARENT_EMAIL);
    expect(renewalEmails).toHaveLength(4);
    expect(renewalEmails[0]?.subject).toBe("We couldn't renew your Pro Plan");

    clock.set(new Date("2026-02-22T09:59:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 0 });
    clock.set(new Date("2026-02-22T10:00:00Z"));
    expect(await commerce.runRenewals()).toMatchObject({ downgraded: 1 });

    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await billing.balance(accountId)).toEqual({ plan: 0, pack: 5, total: 5 });
    expect(await commerce.subscription(accountId)).toBeNull();
    expect((await children.list(accountId)).map((child) => child.readOnly)).toEqual([false, true]);
    expect(email.sentTo(PARENT_EMAIL).at(-1)?.subject).toBe("Your Account is back on Free");
  });

  it("a renewal paid during the grace period keeps Pro", async () => {
    const { commerce, billing, accountId, clock } = world;
    await world.goPro();

    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();
    await world.answerCharge("renewal.failed");
    clock.set(new Date("2026-02-17T10:00:00Z"));
    await commerce.runRenewals();
    await world.answerCharge("renewal.succeeded");

    clock.set(new Date("2026-02-25T10:00:00Z"));
    await commerce.runRenewals();
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect((await commerce.subscription(accountId))?.renewal).toBeNull();
  });

  it("a cancel keeps Pro until the end of the paid period, then Free with no charge", async () => {
    const { commerce, billing, accountId, clock, payments } = world;
    await world.goPro();

    expect(await commerce.cancel(accountId)).toBe(true);
    clock.set(new Date("2026-02-15T09:59:00Z"));
    await commerce.runRenewals();
    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect(await commerce.subscription(accountId)).toMatchObject({ cancelAtPeriodEnd: true });

    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();

    expect(payments.charges).toEqual([]);
    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await billing.balance(accountId)).toEqual({ plan: 0, pack: 0, total: 0 });
  });

  it("a cancel can be undone before the period ends", async () => {
    const { commerce, accountId, clock } = world;
    await world.goPro();
    await commerce.cancel(accountId);

    expect(await commerce.resume(accountId)).toBe(true);
    clock.set(new Date("2026-02-15T10:00:00Z"));

    expect(await commerce.runRenewals()).toMatchObject({ charged: 1, downgraded: 0 });
  });

  it("the dashboard counts active Pro Accounts and card revenue", async () => {
    const { commerce, clock } = world;
    await world.goPro();
    await world.buyPack();
    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();
    await world.answerCharge("renewal.succeeded");

    expect(await commerce.dashboard(new Date("2026-01-01T00:00:00Z"))).toEqual({
      activePro: 1,
      pendingPayments: 0,
      revenueMinorByMethod: { card: 9900 + 5900 + 9900, youcanpay: 0, transfer: 0 },
    });
    expect(await commerce.dashboard(new Date("2026-02-01T00:00:00Z"))).toEqual({
      activePro: 1,
      pendingPayments: 0,
      revenueMinorByMethod: { card: 9900, youcanpay: 0, transfer: 0 },
    });
  });
});
