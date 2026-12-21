import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type CommerceWorld, createCommerceWorld, PARENT_EMAIL } from "./commerce-world";

const OPTIONS = { returnUrl: "/account", locale: "en" as const };

describe("commerce: renewals only answer the charge they belong to", () => {
  let world: CommerceWorld;

  beforeEach(async () => {
    world = await createCommerceWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a second Pro checkout paid later never replaces the first Subscription", async () => {
    const { commerce, billing, accountId, payments } = world;
    const monthly = await commerce.buyPro(accountId, "monthly", OPTIONS);
    const yearly = await commerce.buyPro(accountId, "yearly", OPTIONS);
    if (monthly.kind !== "checkout" || yearly.kind !== "checkout") throw new Error("no checkout");
    await world.post(payments.webhook("payment.succeeded", monthly.session.reference));
    await billing.spend(accountId, 3, "story");

    await world.post(payments.webhook("payment.succeeded", yearly.session.reference));

    expect(await commerce.subscription(accountId)).toMatchObject({
      period: "monthly",
      reference: monthly.session.reference,
    });
    expect(await billing.balance(accountId)).toEqual({ plan: 5, pack: 0, total: 5 });
  });

  it("renewal events while no renewal is due change nothing and send no email", async () => {
    const { commerce, accountId, payments, email } = world;
    const reference = await world.goPro();

    await world.post(payments.webhook("renewal.succeeded", reference));
    await world.post(payments.webhook("renewal.failed", reference));

    expect(await commerce.subscription(accountId)).toMatchObject({
      paidUntil: new Date("2026-02-15T10:00:00Z"),
      renewal: null,
    });
    expect(email.sentTo(PARENT_EMAIL)).toEqual([]);
  });

  it("a renewal is paid once, however many successes arrive", async () => {
    const { commerce, accountId, clock, payments } = world;
    const reference = await world.goPro();
    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();

    await world.answerCharge("renewal.succeeded");
    await world.post(payments.webhook("renewal.succeeded", reference));

    expect((await commerce.subscription(accountId))?.paidUntil).toEqual(
      new Date("2026-03-15T10:00:00Z"),
    );
  });

  it("no retry is sent while the last charge is unanswered", async () => {
    const { commerce, clock, payments } = world;
    await world.goPro();
    clock.set(new Date("2026-02-15T10:00:00Z"));
    await commerce.runRenewals();

    clock.set(new Date("2026-02-17T10:00:00Z"));
    await commerce.runRenewals();
    expect(payments.charges).toHaveLength(1);

    await world.answerCharge("renewal.failed");
    await commerce.runRenewals();
    expect(payments.charges).toHaveLength(2);
  });

  it("a charge that can't be sent counts as a failed one, with its email", async () => {
    const { commerce, accountId, clock, payments, email } = world;
    await world.goPro();
    payments.failCharges = true;
    clock.set(new Date("2026-02-15T10:00:00Z"));

    await commerce.runRenewals();

    expect((await commerce.subscription(accountId))?.renewal).toMatchObject({ failures: 1 });
    expect(email.sentTo(PARENT_EMAIL)).toHaveLength(1);
  });
});
