import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCommerce } from "../../payments/index";
import { createFakePayments } from "../../payments/testing";
import { type AdminWorld, createAdminWorld } from "./world";

const PDF = new TextEncoder().encode("%PDF-1.4\n receipt");
const BANK = { holder: "Stories Book SARL", bank: "CIH Bank", rib: "230 780 0000000000000000 11" };

describe("admin: Pending payments", () => {
  let world: AdminWorld;

  beforeEach(async () => {
    world = await createAdminWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  /** A Parent who bought Pro by transfer and uploaded the receipt. Returns [accountId, reference]. */
  async function transferInReview(name: string): Promise<[string, string]> {
    const { database, clock, email, storage } = world;
    const commerce = createCommerce({
      db: database.db,
      payments: createFakePayments({ webhookSecret: "whsec" }),
      bank: BANK,
      storage,
      clock,
      email,
      appUrl: "https://app.test",
    });
    const accountId = await world.parent(name);
    const started = await commerce.buyPro(accountId, "yearly", {
      returnUrl: "/account",
      locale: "fr",
      method: "transfer",
    });
    if (started.kind !== "checkout") throw new Error("no transfer");
    const { reference } = started.session;
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF, amountMinor: 99000 });
    return [accountId, reference];
  }

  it("the queue lists receipts to review; validating grants Pro and is audited", async () => {
    const { admin, billing, sara } = world;
    const [accountId, reference] = await transferInReview("Amina");

    expect(await admin.pendingPayments()).toMatchObject([
      { reference, accountId, amountMinor: 99000, declaredAmountMinor: 99000 },
    ]);
    expect((await admin.dashboard("30d")).commerce.pendingPayments).toBe(1);
    expect(await admin.transferReceipt(reference)).toEqual({
      data: PDF,
      contentType: "application/pdf",
    });

    expect(await admin.validateTransfer(sara, reference)).toEqual({ kind: "done" });

    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect(await admin.pendingPayments()).toEqual([]);
    expect(await admin.auditLog({ target: `transfer:${reference}` })).toMatchObject([
      { action: "transfer.validate", actorId: sara.id },
    ]);
    expect(world.email.sentTo("amina@example.com").at(-1)?.subject).toBe(
      "Votre virement est confirmé",
    );
  });

  it("rejecting needs a reason, which is emailed and audited", async () => {
    const { admin, billing, sara } = world;
    const [accountId, reference] = await transferInReview("Omar");

    expect(await admin.rejectTransfer(sara, reference, "")).toEqual({ kind: "reason-required" });
    expect(await admin.rejectTransfer(sara, reference, "Montant incomplet")).toEqual({
      kind: "done",
    });

    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await admin.auditLog({ target: `transfer:${reference}` })).toMatchObject([
      { action: "transfer.reject", reason: "Montant incomplet" },
    ]);
    expect(world.email.sentTo("omar@example.com").at(-1)?.text).toContain("Montant incomplet");
  });
});
