import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ADDRESS, createPrintingWorld, type PrintingWorld } from "./world";

describe("printing: ordering and paying for a Printed Book", () => {
  let world: PrintingWorld;

  beforeEach(async () => {
    world = await createPrintingWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a Free Parent pays the Plan Version's 249 MAD plus 30 MAD delivery", async () => {
    expect(await world.printing.price(world.accountId)).toEqual({
      bookMinor: 24900,
      discountPercent: 0,
      discountMinor: 0,
      deliveryMinor: 3000,
      totalMinor: 27900,
      depositMinor: 8400,
      cashMinor: 19500,
    });
  });

  it("the price follows the Plan Version's book price and an Override's discount", async () => {
    await world.plans.saveDraft("free", { printedBookPriceMinor: 19900 });
    const published = await world.plans.publish("free");
    if (published.kind !== "published") throw new Error("not published");
    await world.plans.migrate([world.accountId], published.version.id);
    await world.billing.setOverride(world.accountId, { printedBookDiscountPercent: 10 }, "Friend");

    expect(await world.printing.price(world.accountId)).toMatchObject({
      bookMinor: 19900,
      discountPercent: 10,
      discountMinor: 1990,
      totalMinor: 20910,
    });
  });

  it("with the Pro discount, cash on delivery leaves the courier a whole dirham amount", async () => {
    await world.goPro();

    expect(await world.printing.price(world.accountId)).toMatchObject({
      totalMinor: 24165,
      depositMinor: 7265,
      cashMinor: 16900,
    });
  });

  it("a Pro Parent's order applies the Pro discount (-15%) to the book, not to delivery", async () => {
    await world.goPro();
    const storyId = await world.story();

    const orderId = await world.order(storyId);

    const order = await world.printing.of(world.accountId, orderId);
    expect(order?.price).toEqual({
      bookMinor: 24900,
      discountPercent: 15,
      discountMinor: 3735,
      deliveryMinor: 3000,
      totalMinor: 24165,
    });
    expect(order).toMatchObject({ status: "pending-payment", dueOnlineMinor: 24165 });
  });

  it("an order keeps the price it was made at, whatever the Plan becomes", async () => {
    const storyId = await world.story();
    const orderId = await world.order(storyId);
    await world.goPro();

    expect((await world.printing.of(world.accountId, orderId))?.price.totalMinor).toBe(27900);
  });

  it("paid by card, the order is Paid and the Parent emailed", async () => {
    const storyId = await world.story();
    const orderId = await world.order(storyId);

    const reference = await world.pay(orderId);
    expect(world.payments.checkouts.at(-1)).toMatchObject({ reference, amountMinor: 27900 });
    expect((await world.printing.of(world.accountId, orderId))?.status).toBe("pending-payment");
    await world.succeed(reference);

    expect(await world.printing.of(world.accountId, orderId)).toMatchObject({
      status: "paid",
      paidOnlineMinor: 27900,
      cashDueMinor: 0,
    });
    expect(world.subjects()).toContain(`Your Printed Book ${orderId} is paid`);
  });

  it("cash on delivery pays a ~30% deposit online, the rest in cash", async () => {
    const storyId = await world.story();
    const orderId = await world.order(storyId, { payment: "cod" });

    await world.payByCard(orderId);

    expect(world.payments.checkouts.at(-1)?.amountMinor).toBe(8400);
    expect(await world.printing.of(world.accountId, orderId)).toMatchObject({
      status: "deposit-paid",
      dueOnlineMinor: 8400,
      paidOnlineMinor: 8400,
      cashDueMinor: 19500,
    });
    const [message] = world.email.sent.filter((sent) => sent.subject.includes("deposit"));
    expect(message?.text).toContain("195.00");
  });

  it("by bank transfer, nothing moves until an Admin validates it", async () => {
    const storyId = await world.story();
    const orderId = await world.order(storyId);
    const reference = await world.pay(orderId, "transfer");
    expect(reference).toMatch(/^SB-/);
    const receipt = new TextEncoder().encode("%PDF-1.7 receipt");
    await world.commerce.transfers.submitReceipt(world.accountId, reference, { file: receipt });
    expect((await world.printing.of(world.accountId, orderId))?.status).toBe("pending-payment");
    expect(await world.commerce.transfers.of(world.accountId, reference)).toMatchObject({
      purchase: { kind: "printed-book", orderId },
      amountMinor: 27900,
    });

    expect(await world.commerce.transfers.validate(reference)).toEqual({ kind: "done" });

    expect((await world.printing.of(world.accountId, orderId))?.status).toBe("paid");
    expect(world.subjects()).toContain(`Your Printed Book ${orderId} is paid`);
  });

  it("a COD deposit may be paid by bank transfer", async () => {
    const orderId = await world.order(await world.story(), { payment: "cod" });
    const reference = await world.pay(orderId, "transfer");
    const receipt = new TextEncoder().encode("%PDF-1.7 receipt");
    await world.commerce.transfers.submitReceipt(world.accountId, reference, { file: receipt });

    await world.commerce.transfers.validate(reference);

    expect(await world.printing.of(world.accountId, orderId)).toMatchObject({
      status: "deposit-paid",
      paidOnlineMinor: 8400,
    });
  });

  it("a transfer for an order cancelled since can't be validated: it is refunded", async () => {
    const orderId = await world.order(await world.story());
    const reference = await world.pay(orderId, "transfer");
    const receipt = new TextEncoder().encode("%PDF-1.7 receipt");
    await world.commerce.transfers.submitReceipt(world.accountId, reference, { file: receipt });
    await world.move(orderId, { to: "cancelled", reason: "Changed my mind" });

    expect(await world.commerce.transfers.validate(reference)).toEqual({ kind: "order-closed" });
    expect(await world.commerce.transfers.reject(reference, "Order cancelled")).toEqual({
      kind: "done",
    });
  });

  it("a failed card payment leaves the order waiting for payment, payable again", async () => {
    const storyId = await world.story();
    const orderId = await world.order(storyId);
    const reference = await world.pay(orderId);
    const { body, headers } = world.payments.webhook("payment.failed", reference);
    await world.commerce.handleWebhook(
      new Request("https://app.test/api/payments/webhook", { method: "POST", headers, body }),
    );

    expect((await world.printing.of(world.accountId, orderId))?.status).toBe("pending-payment");
    await world.payByCard(orderId);
    expect((await world.printing.of(world.accountId, orderId))?.status).toBe("paid");
  });

  it("a paid order can't be paid again", async () => {
    const storyId = await world.story();
    const orderId = await world.order(storyId);
    const first = await world.pay(orderId);
    const second = await world.pay(orderId);
    await world.succeed(first);

    expect(
      await world.commerce.buyPrintedBook(world.accountId, orderId, {
        returnUrl: "/account",
        locale: "en",
      }),
    ).toEqual({ kind: "not-payable" });
    // A second checkout started before the first was paid grants nothing again.
    await world.succeed(second);
    expect(world.subjects().filter((subject) => subject.endsWith("is paid"))).toHaveLength(1);
  });

  it("a book may hold several finished Chapters of the Series, in order", async () => {
    const first = await world.story();
    const second = await world.nextChapter(first);

    expect(await world.printing.chapters(world.accountId, second)).toEqual([
      { id: first, chapter: 1, title: "Adam and the Moon" },
      { id: second, chapter: 2, title: "Adam and the Moon" },
    ]);
    const orderId = await world.order(first, { storyIds: [second, first] });
    expect((await world.printing.of(world.accountId, orderId))?.storyIds).toEqual([first, second]);
  });

  it("refuses another Account's Story, an unfinished one, or a missing address", async () => {
    const storyId = await world.story();
    const order = (overrides: object) =>
      world.printing.order(world.accountId, {
        storyIds: [storyId],
        payment: "full",
        locale: "en",
        ...ADDRESS,
        ...overrides,
      });

    expect(await order({ storyIds: ["someone-elses"] })).toEqual({
      kind: "invalid",
      field: "chapters",
    });
    expect(await order({ storyIds: [storyId, "someone-elses"] })).toEqual({
      kind: "invalid",
      field: "chapters",
    });
    expect(await order({ city: "  " })).toEqual({ kind: "invalid", field: "city" });
    expect(await order({ phone: "call me" })).toEqual({ kind: "invalid", field: "phone" });
    expect(await world.printing.of("someone-else", await world.order(storyId))).toBeNull();
  });
});
