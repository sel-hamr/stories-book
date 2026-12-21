import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { type Billing, createBilling } from "../index";
import { insertAccount } from "./accounts";

describe("billing: Plans and the Credits ledger", () => {
  let database: TestDatabase;
  let billing: Billing;
  let accountId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    billing = createBilling({ db: database.db, clock: createFakeClock() });
    accountId = await insertAccount(database.db, "amina@example.com");
  });

  afterEach(async () => {
    await database.close();
  });

  it("a new Account joins the current Free Plan Version with 2 welcome Credits", async () => {
    await billing.enroll(accountId);

    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 0, total: 2 });
    expect(await billing.entitlements(accountId)).toEqual({
      plan: { id: "free", name: "Free", version: 1 },
      hd: false,
      narration: false,
      cleanPdf: false,
      childProfileCap: 1,
      storyLengths: ["short", "medium", "long"],
      printedBookDiscountPercent: 0,
    });
  });

  it("enrolling twice grants the welcome Credits once", async () => {
    await billing.enroll(accountId);
    await billing.enroll(accountId);

    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 0, total: 2 });
  });

  it("spends Plan Credits before Pack Credits", async () => {
    await billing.enroll(accountId);
    await billing.grantPackCredits(accountId, 5, "credit-pack");

    const result = await billing.spend(accountId, 3, "story");

    expect(result).toMatchObject({ kind: "spent", fromPlan: 2, fromPack: 1 });
    expect(await billing.balance(accountId)).toEqual({ plan: 0, pack: 4, total: 4 });
  });

  it("refuses a spend above the balance and takes nothing", async () => {
    await billing.enroll(accountId);

    const result = await billing.spend(accountId, 3, "story");

    expect(result).toEqual({ kind: "insufficient", balance: { plan: 2, pack: 0, total: 2 } });
    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 0, total: 2 });
  });

  it("a refund returns Credits to the buckets they came from, once", async () => {
    await billing.enroll(accountId);
    await billing.grantPackCredits(accountId, 5, "credit-pack");
    const spent = await billing.spend(accountId, 3, "story");
    if (spent.kind !== "spent") throw new Error("expected a spend");
    await billing.spend(accountId, 1, "another story");

    await billing.refund(spent.spendId, "generation failed");
    await billing.refund(spent.spendId, "generation failed");

    // 2 plan + 5 pack, spend 3 (2 plan, 1 pack), spend 1 (pack), refund the first spend.
    expect(await billing.balance(accountId)).toEqual({ plan: 2, pack: 4, total: 6 });
  });

  it("Overrides depart from the Plan Version only where they are set", async () => {
    await billing.enroll(accountId);

    await billing.setOverride(accountId, { childProfileCap: 3, hd: true }, "twins and a cousin");

    expect(await billing.entitlements(accountId)).toMatchObject({
      plan: { id: "free" },
      childProfileCap: 3,
      hd: true,
      narration: false,
    });

    await billing.setOverride(accountId, {}, "back to the Plan");
    expect((await billing.entitlements(accountId)).childProfileCap).toBe(1);
  });

  it("an Override needs a reason", async () => {
    await billing.enroll(accountId);

    await expect(billing.setOverride(accountId, { hd: true }, " ")).rejects.toThrow(/reason/);
  });

  it("prices actions with the seeded Credit costs", async () => {
    expect(await billing.costOf(["story-short"])).toBe(1);
    expect(await billing.costOf(["story-long", "narration"])).toBe(3);
  });
});
