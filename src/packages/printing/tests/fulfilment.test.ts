import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { nextSteps, type PrintedBookStatus } from "../index";
import { createPrintingWorld, PARENT_EMAIL, type PrintingWorld } from "./world";

describe("printing: an Admin fulfils a Printed Book", () => {
  let world: PrintingWorld;

  beforeEach(async () => {
    world = await createPrintingWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  async function paidOrder(payment: "full" | "cod" = "full") {
    const orderId = await world.order(await world.story(), { payment });
    await world.payByCard(orderId);
    return orderId;
  }

  const status = async (orderId: string) => (await world.printing.find(orderId))?.status;

  it("moves Paid → Printing → Shipped → Delivered, emailing the Parent at each step", async () => {
    const orderId = await paidOrder();

    expect(await world.move(orderId, { to: "printing" })).toMatchObject({
      kind: "done",
      before: "paid",
    });
    expect(
      await world.move(orderId, { to: "shipped", carrier: "Amana", trackingNumber: "AM123MA" }),
    ).toMatchObject({ kind: "done", before: "printing" });
    expect(await world.move(orderId, { to: "delivered" })).toMatchObject({ kind: "done" });

    expect(await world.printing.find(orderId)).toMatchObject({
      status: "delivered",
      carrier: "Amana",
      trackingNumber: "AM123MA",
    });
    expect(world.subjects()).toEqual([
      `Your Printed Book ${orderId} is paid`,
      `Your Printed Book ${orderId} is being printed`,
      `Your Printed Book ${orderId} is on its way`,
      `Your Printed Book ${orderId} was delivered`,
    ]);
    const shipped = world.email
      .sentTo(PARENT_EMAIL)
      .find((sent) => sent.subject.includes("on its way"));
    expect(shipped?.text).toContain("Amana");
    expect(shipped?.text).toContain("AM123MA");
    expect(shipped?.text).toContain(`https://app.test/account/printed-books/${orderId}`);
  });

  it("offers each order its next steps: Delivered when paid in full, Cash collected for COD", () => {
    const steps = (status: PrintedBookStatus, payment: "full" | "cod") =>
      nextSteps({ status, payment });

    expect(steps("pending-payment", "full")).toEqual(["cancelled"]);
    expect(steps("deposit-paid", "cod")).toEqual(["printing", "cancelled"]);
    expect(steps("printing", "full")).toEqual(["shipped", "cancelled"]);
    expect(steps("shipped", "full")).toEqual(["delivered", "cancelled"]);
    expect(steps("shipped", "cod")).toEqual(["cash-collected", "cancelled"]);
    expect(steps("delivered", "cod")).toEqual([]);
    expect(steps("cancelled", "full")).toEqual([]);
  });

  it("enforces the status flow: no step skipped, none taken twice", async () => {
    const unpaid = await world.order(await world.story());
    expect(await world.move(unpaid, { to: "printing" })).toEqual({
      kind: "wrong-status",
      status: "pending-payment",
    });
    const orderId = await paidOrder();
    const ship = { to: "shipped", carrier: "CTM", trackingNumber: "CTM-9" } as const;
    expect(await world.move(orderId, ship)).toEqual({
      kind: "wrong-status",
      status: "paid",
    });
    expect(await world.move(orderId, { to: "delivered" })).toMatchObject({
      kind: "wrong-status",
    });
    await world.move(orderId, { to: "printing" });
    expect(await world.move(orderId, { to: "printing" })).toEqual({
      kind: "wrong-status",
      status: "printing",
    });
    expect(await world.move("PB-NOPE", { to: "printing" })).toEqual({
      kind: "not-found",
    });
  });

  it("Shipped requires both a carrier and a tracking number", async () => {
    const orderId = await paidOrder();
    await world.move(orderId, { to: "printing" });
    const emailsBefore = world.email.sent.length;

    for (const missing of [
      { carrier: "", trackingNumber: "AM1" },
      { carrier: "Amana", trackingNumber: "  " },
    ]) {
      expect(await world.move(orderId, { to: "shipped", ...missing })).toEqual({
        kind: "tracking-required",
      });
    }
    expect(await status(orderId)).toBe("printing");
    expect(world.email.sent.length).toBe(emailsBefore);
  });

  it("cash on delivery: Delivered only through Cash collected", async () => {
    const orderId = await paidOrder("cod");
    await world.move(orderId, { to: "printing" });
    await world.move(orderId, { to: "shipped", carrier: "Amana", trackingNumber: "A1" });

    expect(await world.move(orderId, { to: "delivered" })).toEqual({
      kind: "cash-on-delivery",
    });
    expect(await world.move(orderId, { to: "cash-collected" })).toMatchObject({
      kind: "done",
    });

    expect(await world.printing.find(orderId)).toMatchObject({
      status: "delivered",
      cashCollectedAt: world.clock.now(),
    });
    expect(world.subjects().at(-1)).toBe(`Your Printed Book ${orderId} was delivered`);
    expect(world.email.sentTo(PARENT_EMAIL).at(-1)?.text).toContain("195.00");
  });

  it("Cash collected is only for cash on delivery", async () => {
    const orderId = await paidOrder("full");
    await world.move(orderId, { to: "printing" });
    await world.move(orderId, { to: "shipped", carrier: "Amana", trackingNumber: "A1" });

    expect(await world.move(orderId, { to: "cash-collected" })).toEqual({
      kind: "not-cash-on-delivery",
    });
  });

  it("a refused parcel cancels the order and keeps the deposit", async () => {
    const orderId = await paidOrder("cod");
    await world.move(orderId, { to: "printing" });
    await world.move(orderId, { to: "shipped", carrier: "Amana", trackingNumber: "A1" });

    const refused = await world.move(orderId, {
      to: "cancelled",
      reason: "Parcel refused at the door",
      parcelRefused: true,
    });

    expect(refused).toMatchObject({ kind: "done", refundDueMinor: 0 });
    expect(await world.printing.find(orderId)).toMatchObject({
      status: "cancelled",
      parcelRefused: true,
      paidOnlineMinor: 8400,
      cancelReason: "Parcel refused at the door",
    });
    const email = world.email.sentTo(PARENT_EMAIL).at(-1);
    expect(email?.subject).toBe(`Your Printed Book order ${orderId} is cancelled`);
    expect(email?.text).toContain("not refunded");
  });

  it("only a shipped cash on delivery parcel can be refused", async () => {
    const full = await paidOrder("full");
    const cod = await paidOrder("cod");
    const refuse = { to: "cancelled", reason: "Refused", parcelRefused: true } as const;

    expect(await world.move(full, refuse)).toEqual({ kind: "not-cash-on-delivery" });
    expect(await world.move(cod, refuse)).toEqual({
      kind: "wrong-status",
      status: "deposit-paid",
    });
  });

  it("cancelling needs a reason, emails it, and says what to refund", async () => {
    const orderId = await paidOrder("full");

    expect(await world.move(orderId, { to: "cancelled", reason: " " })).toEqual({
      kind: "reason-required",
    });
    const cancelled = await world.move(orderId, {
      to: "cancelled",
      reason: "The printer broke down",
    });

    expect(cancelled).toMatchObject({ kind: "done", refundDueMinor: 27900 });
    expect(world.email.sentTo(PARENT_EMAIL).at(-1)?.text).toContain("The printer broke down");
    expect(await world.move(orderId, { to: "printing" })).toEqual({
      kind: "wrong-status",
      status: "cancelled",
    });
    // Delivered and cancelled orders are closed.
    expect(await world.move(orderId, { to: "cancelled", reason: "again" })).toEqual({
      kind: "wrong-status",
      status: "cancelled",
    });
  });

  it("a cancelled unpaid order emails the Parent, refunds nothing, and ignores a late payment", async () => {
    const orderId = await world.order(await world.story());
    const reference = await world.pay(orderId);

    const cancelled = await world.move(orderId, { to: "cancelled", reason: "Ordered by mistake" });
    await world.succeed(reference);

    expect(cancelled).toMatchObject({ kind: "done", refundDueMinor: 0 });
    expect(world.subjects()).toEqual([`Your Printed Book order ${orderId} is cancelled`]);
    expect(await status(orderId)).toBe("cancelled");
  });

  it("cancelling a COD order before shipping refunds its deposit", async () => {
    const orderId = await paidOrder("cod");

    const cancelled = await world.move(orderId, { to: "cancelled", reason: "Out of stock" });

    expect(cancelled).toMatchObject({ kind: "done", refundDueMinor: 8400 });
    expect(await world.printing.find(orderId)).toMatchObject({ parcelRefused: false });
  });

  it("lists orders newest first, by status, and counts them", async () => {
    const storyId = await world.story();
    const first = await world.order(storyId);
    world.clock.advance({ minutes: 1 });
    const second = await world.order(storyId, { payment: "cod" });
    await world.payByCard(second);

    expect((await world.printing.list()).map((order) => order.id)).toEqual([second, first]);
    expect((await world.printing.list("deposit-paid")).map((order) => order.id)).toEqual([second]);
    expect(await world.printing.countsByStatus()).toEqual({
      "pending-payment": 1,
      paid: 0,
      "deposit-paid": 1,
      printing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    });
    expect((await world.printing.ofAccount(world.accountId)).map((order) => order.id)).toEqual([
      second,
      first,
    ]);
  });
});
