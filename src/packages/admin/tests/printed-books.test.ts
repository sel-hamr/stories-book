import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCommerce } from "../../payments/index";
import { createFakePayments } from "../../payments/testing";
import { printedBookTarget } from "../index";
import { type AdminWorld, createAdminWorld } from "./world";

const ADDRESS = {
  recipient: "Omar Bennani",
  phone: "0612345678",
  address: "5 avenue Hassan II",
  city: "Rabat",
};

describe("admin: Printed Book orders", () => {
  let world: AdminWorld;
  // One card provider for every order, so checkout references never clash.
  let payments: ReturnType<typeof createFakePayments>;

  beforeEach(async () => {
    world = await createAdminWorld();
    payments = createFakePayments({ webhookSecret: "whsec" });
  });

  afterEach(async () => {
    await world.database.close();
  });

  /** A Parent (Omar by default) orders a book of his Story and pays it (in full or its deposit) by card. */
  async function paidOrder(
    payment: "full" | "cod",
    name = "Omar",
  ): Promise<{ omar: string; orderId: string }> {
    const { database, clock, email, storage } = world;
    const commerce = createCommerce({
      db: database.db,
      payments,
      storage,
      clock,
      email,
      appUrl: "https://app.test",
    });
    const omar = await world.parent(name);
    await world.billing.grantPackCredits(omar, 5, "tests");
    const storyId = await world.story(omar);
    const ordered = await commerce.printing.order(omar, {
      storyIds: [storyId],
      payment,
      locale: "fr",
      ...ADDRESS,
    });
    if (ordered.kind !== "ordered") throw new Error("not ordered");
    const started = await commerce.buyPrintedBook(omar, ordered.order.id, {
      returnUrl: "/account",
      locale: "fr",
    });
    if (started.kind !== "checkout") throw new Error("no checkout");
    const { body, headers } = payments.webhook("payment.succeeded", started.session.reference);
    await commerce.handleWebhook(
      new Request("https://app.test/api/payments/webhook", { method: "POST", headers, body }),
    );
    return { omar, orderId: ordered.order.id };
  }

  it("lists orders and moves one to Shipped with its tracking, audited", async () => {
    const { admin, sara } = world;
    const { orderId } = await paidOrder("full");

    expect((await admin.printedBooks("paid")).map((order) => order.id)).toEqual([orderId]);
    await admin.movePrintedBook(sara, orderId, { to: "printing" });
    const shipped = await admin.movePrintedBook(sara, orderId, {
      to: "shipped",
      carrier: "Amana",
      trackingNumber: "RR123456789MA",
    });

    expect(shipped).toMatchObject({ kind: "done", before: "printing" });
    expect(await admin.printedBook(orderId)).toMatchObject({
      status: "shipped",
      carrier: "Amana",
      trackingNumber: "RR123456789MA",
      city: "Rabat",
    });
    const log = await admin.auditLog({ target: printedBookTarget(orderId) });
    expect(log.map((entry) => entry.action)).toEqual([
      "printed-book.shipped",
      "printed-book.printing",
    ]);
    expect(log[0]).toMatchObject({
      actorId: sara.id,
      before: { status: "printing" },
      after: { status: "shipped", carrier: "Amana", trackingNumber: "RR123456789MA" },
    });
    // The Parent got an email in French, with the tracking.
    const last = world.email.sentTo("omar@example.com").at(-1);
    expect(last?.subject).toBe(`Votre livre imprimé ${orderId} est en route`);
    expect(last?.text).toContain("RR123456789MA");
  });

  it("refusals are not audited; a cancellation keeps its reason in the log", async () => {
    const { admin, sara } = world;
    const { orderId } = await paidOrder("cod");

    expect(await admin.movePrintedBook(sara, orderId, { to: "delivered" })).toMatchObject({
      kind: "wrong-status",
    });
    await admin.movePrintedBook(sara, orderId, { to: "cancelled", reason: "Out of paper" });

    const log = await admin.auditLog({ target: printedBookTarget(orderId) });
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      action: "printed-book.cancelled",
      reason: "Out of paper",
      before: { status: "deposit-paid" },
      after: { status: "cancelled" },
    });
  });

  it("the dashboard counts Printed Books by status", async () => {
    const { admin, sara } = world;
    const { orderId } = await paidOrder("full");
    await paidOrder("cod", "Yasmine");
    await admin.movePrintedBook(sara, orderId, { to: "printing" });

    expect((await admin.dashboard("30d")).printedBooks).toMatchObject({
      "pending-payment": 0,
      paid: 0,
      "deposit-paid": 1,
      printing: 1,
    });
  });

  it("an Account's deletion removes its orders and delivery address", async () => {
    const { admin, sara } = world;
    const { omar, orderId } = await paidOrder("full");

    await admin.deleteAccount(sara, omar, "Asked by the Parent");

    expect(await admin.printedBook(orderId)).toBeNull();
  });
});
