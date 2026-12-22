import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type CommerceWorld, createCommerceWorld, PARENT_EMAIL } from "./commerce-world";

const PDF = new TextEncoder().encode("%PDF-1.7\n receipt");
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const BY_TRANSFER = { returnUrl: "/account", locale: "en" as const, method: "transfer" as const };

describe("bank transfer: RIB, reference, receipt, Admin validation", () => {
  let world: CommerceWorld;

  beforeEach(async () => {
    world = await createCommerceWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  async function startTransfer(kind: "pro" | "pack" = "pro"): Promise<string> {
    const { commerce, accountId } = world;
    const started =
      kind === "pro"
        ? await commerce.buyPro(accountId, "monthly", BY_TRANSFER)
        : await commerce.buyCreditPack(accountId, "pack-5", BY_TRANSFER);
    if (started.kind !== "checkout") throw new Error(`no transfer: ${started.kind}`);
    return started.session.reference;
  }

  it("buying by transfer gives a unique SB- reference, the RIB and the transfer page", async () => {
    const { commerce, accountId } = world;
    const started = await commerce.buyPro(accountId, "monthly", BY_TRANSFER);
    const other = await startTransfer("pack");

    if (started.kind !== "checkout") throw new Error("no transfer");
    const { reference, checkoutUrl } = started.session;
    expect(reference).toMatch(/^SB-[A-HJ-NP-Z2-9]{5}$/);
    expect(other).not.toBe(reference);
    expect(checkoutUrl).toBe(`/account/transfer/${reference}`);
    expect(commerce.bank).toEqual({
      holder: "Stories Book SARL",
      bank: "Attijariwafa bank",
      rib: "007 780 0001234567890123 45",
    });
    expect(await commerce.transfers.of(accountId, reference)).toMatchObject({
      reference,
      amountMinor: 9900,
      purchase: { kind: "subscription", period: "monthly" },
      status: "awaiting-receipt",
    });
    // No provider is involved.
    expect(world.payments.checkouts).toEqual([]);
  });

  it("the receipt enters the Pending payments queue; nothing is granted before validation", async () => {
    const { commerce, billing, accountId } = world;
    const reference = await startTransfer();

    const submitted = await commerce.transfers.submitReceipt(accountId, reference, {
      file: PNG,
      amount: "99,00",
      paidOn: "2026-01-15",
    });

    expect(submitted).toEqual({ kind: "submitted" });
    expect(await commerce.transfers.pending()).toMatchObject([
      { reference, status: "in-review", declaredAmountMinor: 9900, declaredPaidOn: "2026-01-15" },
    ]);
    expect((await commerce.dashboard(new Date(0))).pendingPayments).toBe(1);
    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await commerce.subscription(accountId)).toBeNull();
    expect(await commerce.transfers.receipt(reference)).toEqual({
      data: PNG,
      contentType: "image/png",
    });
  });

  it("validation grants Pro with its Plan Credits and emails the Parent", async () => {
    const { commerce, billing, accountId, email } = world;
    const reference = await startTransfer();
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });

    expect(await commerce.transfers.validate(reference)).toEqual({ kind: "done" });

    expect((await billing.entitlements(accountId)).plan.id).toBe("pro");
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
    expect(await commerce.subscription(accountId)).toMatchObject({
      method: "transfer",
      prepaid: true,
      paidUntil: new Date("2026-02-15T10:00:00Z"),
    });
    expect(await commerce.transfers.pending()).toEqual([]);
    expect(email.sentTo(PARENT_EMAIL).at(-1)).toMatchObject({
      subject: "Your bank transfer is confirmed",
      text: expect.stringContaining(reference),
    });
    // A second decision changes nothing.
    expect(await commerce.transfers.validate(reference)).toEqual({ kind: "already-decided" });
    expect(await commerce.transfers.reject(reference, "late")).toEqual({
      kind: "already-decided",
    });
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
  });

  it("a validated Credit Pack transfer adds its Pack Credits and counts as transfer revenue", async () => {
    const { commerce, billing, accountId } = world;
    const reference = await startTransfer("pack");
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });
    await commerce.transfers.validate(reference);

    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 5, total: 7 });
    expect((await commerce.dashboard(new Date(0))).revenueMinorByMethod).toEqual({
      card: 0,
      youcanpay: 0,
      transfer: 5900,
    });
  });

  it("rejection needs a reason, grants nothing and emails the reason", async () => {
    const { commerce, billing, accountId, email } = world;
    const reference = await startTransfer();
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });

    expect(await commerce.transfers.reject(reference, "  ")).toEqual({ kind: "reason-required" });
    expect(await commerce.transfers.reject(reference, "No transfer received")).toEqual({
      kind: "done",
    });

    expect((await billing.entitlements(accountId)).plan.id).toBe("free");
    expect(await commerce.transfers.of(accountId, reference)).toMatchObject({
      status: "rejected",
      rejectionReason: "No transfer received",
    });
    const sent = email.sentTo(PARENT_EMAIL).at(-1);
    expect(sent?.subject).toBe("We couldn't confirm your bank transfer");
    expect(sent?.text).toContain("No transfer received");
    expect(await commerce.transfers.validate(reference)).toEqual({ kind: "already-decided" });
  });

  it("only a screenshot or PDF of the Parent's own transfer is accepted, before any decision", async () => {
    const { commerce, accountId } = world;
    const reference = await startTransfer();
    const upload = (file: Uint8Array, owner = accountId) =>
      commerce.transfers.submitReceipt(owner, reference, { file });

    expect(await commerce.transfers.validate(reference)).toEqual({ kind: "no-receipt" });
    expect(await upload(new TextEncoder().encode("<html>"))).toEqual({ kind: "invalid-file" });
    expect(await upload(PDF, "someone-else")).toEqual({ kind: "not-found" });
    expect(
      await commerce.transfers.submitReceipt(accountId, reference, { file: PDF, amount: "-5" }),
    ).toEqual({ kind: "invalid-details" });
    expect(await upload(PDF)).toEqual({ kind: "submitted" });
    await commerce.transfers.validate(reference);
    expect(await upload(PNG)).toEqual({ kind: "already-decided" });
  });

  it("a receipt is deleted 90 days after the decision; the reference and amount stay", async () => {
    const { commerce, accountId, clock, storage } = world;
    const reference = await startTransfer("pack");
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });
    clock.advance({ days: 1 });
    await commerce.transfers.validate(reference);

    clock.advance({ days: 89, hours: 23 });
    expect(await commerce.runRenewals()).toMatchObject({ receiptsPurged: 0 });
    expect(storage.keys()).toHaveLength(1);

    clock.advance({ hours: 1 });
    expect(await commerce.runRenewals()).toMatchObject({ receiptsPurged: 1 });
    expect(storage.keys()).toEqual([]);
    expect(await commerce.transfers.receipt(reference)).toBeNull();
    expect(await commerce.transfers.of(accountId, reference)).toMatchObject({
      reference,
      amountMinor: 5900,
      status: "validated",
      receiptType: null,
    });
    expect(await commerce.runRenewals()).toMatchObject({ receiptsPurged: 0 });
  });

  it("a new receipt replaces the earlier one; none can replace a decided one", async () => {
    const { commerce, accountId, clock, storage } = world;
    const reference = await startTransfer();
    await commerce.transfers.submitReceipt(accountId, reference, { file: PNG });
    clock.advance({ minutes: 5 });
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });

    expect(storage.keys()).toHaveLength(1);
    expect((await commerce.transfers.receipt(reference))?.contentType).toBe("application/pdf");

    await commerce.transfers.validate(reference);
    clock.advance({ minutes: 5 });
    await commerce.transfers.submitReceipt(accountId, reference, { file: PNG });
    expect(storage.keys()).toHaveLength(1);
    expect((await commerce.transfers.receipt(reference))?.data).toEqual(PDF);
  });

  it("an Account's receipts are deleted with it; the transfers stay", async () => {
    const { commerce, accountId, storage } = world;
    const reference = await startTransfer("pack");
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });

    await commerce.transfers.purgeAccount(accountId);

    expect(storage.keys()).toEqual([]);
    expect(await commerce.transfers.receipt(reference)).toBeNull();
    expect(await commerce.transfers.pending()).toMatchObject([{ reference, amountMinor: 5900 }]);
  });

  it("a Pro transfer is not validated over a card Subscription paid since", async () => {
    const { commerce, accountId, billing } = world;
    const reference = await startTransfer();
    await commerce.transfers.submitReceipt(accountId, reference, { file: PDF });
    await world.goPro();

    expect(await commerce.transfers.validate(reference)).toEqual({ kind: "already-subscribed" });
    expect(await commerce.transfers.reject(reference, "Paid by card: refunded")).toEqual({
      kind: "done",
    });
    expect(await commerce.subscription(accountId)).toMatchObject({ method: "card" });
    expect(await billing.balance(accountId)).toEqual({ plan: 8, pack: 0, total: 8 });
  });

  it("a card Pro can't be bought again by transfer", async () => {
    const { commerce, accountId } = world;
    await world.goPro();

    expect(await commerce.buyPro(accountId, "monthly", BY_TRANSFER)).toEqual({
      kind: "already-subscribed",
    });
  });
});
