import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { type Billing, createBilling, createPlans, type Plans } from "../index";
import { insertAccount } from "./accounts";

const DAY = 86_400_000;

describe("billing: Plans as admin data", () => {
  let database: TestDatabase;
  let clock: FakeClock;
  let billing: Billing;
  let plans: Plans;

  beforeEach(async () => {
    database = await createTestDatabase();
    clock = createFakeClock(new Date("2026-03-01T10:00:00Z"));
    billing = createBilling({ db: database.db, clock });
    plans = createPlans({ db: database.db, clock });
  });

  afterEach(async () => {
    await database.close();
  });

  async function parent(email: string) {
    const id = await insertAccount(database.db, email);
    await billing.enroll(id);
    return id;
  }

  it("lists the Plans with their Plan Versions", async () => {
    const list = await plans.list();
    expect(list.map((plan) => plan.id)).toEqual(["free", "pro"]);
    expect(list[1]?.versions[0]).toMatchObject({
      version: 1,
      status: "published",
      priceMonthlyMinor: 9900,
      monthlyCredits: 8,
    });
  });

  it("edits a draft without touching anyone, then publishes it as the Plan's new version", async () => {
    const amina = await parent("amina@example.com");
    const draft = await plans.saveDraft("free", { welcomeCredits: 3, childProfileCap: 2 });
    expect(draft).toMatchObject({ kind: "saved", version: { version: 2, status: "draft" } });
    await plans.saveDraft("free", { welcomeCredits: 4 });
    expect((await plans.list())[0]?.versions).toHaveLength(2);

    expect((await billing.entitlements(amina)).childProfileCap).toBe(1);
    const published = await plans.publish("free");
    expect(published).toMatchObject({
      kind: "published",
      version: { version: 2, welcomeCredits: 4 },
    });

    // New sign-ups join the new version; existing Accounts stay until migrated.
    const yasmine = await parent("yasmine@example.com");
    expect(await billing.balance(yasmine)).toMatchObject({ plan: 4 });
    expect((await billing.entitlements(yasmine)).plan.version).toBe(2);
    expect((await billing.entitlements(amina)).plan.version).toBe(1);
    expect(await plans.publish("free")).toEqual({ kind: "no-draft" });
  });

  it("refuses a draft with impossible values", async () => {
    expect(await plans.saveDraft("pro", { priceMonthlyMinor: -1 })).toEqual({
      kind: "invalid",
      field: "priceMonthlyMinor",
    });
    expect(await plans.saveDraft("pro", { storyLengths: [] })).toEqual({
      kind: "invalid",
      field: "storyLengths",
    });
    expect(await plans.saveDraft("gold", {})).toEqual({ kind: "not-found" });
  });

  it("previews then migrates chosen Accounts at once when the price does not rise", async () => {
    const amina = await parent("amina@example.com");
    const omar = await parent("omar@example.com");
    await plans.saveDraft("free", { childProfileCap: 2 });
    const { version } = (await plans.publish("free")) as { version: { id: number } };

    expect(await plans.preview([amina, omar], version.id)).toEqual({
      affected: 2,
      priceIncrease: false,
    });
    const result = await plans.migrate([amina], version.id);
    expect(result).toEqual({ kind: "migrated", immediate: [amina], scheduled: [] });
    expect((await billing.entitlements(amina)).childProfileCap).toBe(2);
    expect((await billing.entitlements(omar)).childProfileCap).toBe(1);
    // Already there: nothing to do.
    expect(await plans.preview([amina], version.id)).toEqual({ affected: 0, priceIncrease: false });
  });

  it("a price increase waits 30 days, then applies on the next sweep", async () => {
    const amina = await parent("amina@example.com");
    await plans.saveDraft("free", { priceMonthlyMinor: 1000, childProfileCap: 3 });
    const { version } = (await plans.publish("free")) as { version: { id: number } };

    expect(await plans.preview([amina], version.id)).toEqual({ affected: 1, priceIncrease: true });
    const result = await plans.migrate([amina], version.id);
    const effectiveAt = new Date(clock.now().getTime() + 30 * DAY);
    expect(result).toEqual({
      kind: "migrated",
      immediate: [],
      scheduled: [
        {
          accountId: amina,
          planName: "Free",
          effectiveAt,
          period: "monthly",
          fromMinor: 0,
          toMinor: 1000,
          locale: null,
        },
      ],
    });
    expect(await plans.pendingOf(amina)).toEqual({ planVersionId: version.id, effectiveAt });

    clock.advance({ days: 29 });
    expect(await plans.applyDueMigrations()).toBe(0);
    expect((await billing.entitlements(amina)).childProfileCap).toBe(1);

    clock.advance({ days: 1 });
    expect(await plans.applyDueMigrations()).toBe(1);
    expect((await billing.entitlements(amina)).childProfileCap).toBe(3);
    expect(await plans.pendingOf(amina)).toBeNull();
  });

  it("only migrates to a published version of the Account's own Plan", async () => {
    const amina = await parent("amina@example.com");
    const pro = await billing.publishedVersion("pro");
    expect(await plans.preview([amina], pro.id)).toEqual({ affected: 0, priceIncrease: false });
    const draft = await plans.saveDraft("free", {});
    const draftId = (draft as { version: { id: number } }).version.id;
    expect(await plans.migrate([amina], draftId)).toEqual({ kind: "not-published" });
  });

  it("edits Credit costs per action and Credit Packs", async () => {
    await plans.setCreditCost("story-medium", 3);
    expect(await billing.costOf(["story-medium"])).toBe(3);
    expect(await plans.creditCosts()).toContainEqual({ action: "story-medium", credits: 3 });
    expect(await plans.setCreditCost("story-medium", -1)).toBe(false);

    await plans.saveCreditPack({ id: "pack-12", credits: 12, priceMinor: 11900, active: true });
    await plans.saveCreditPack({ id: "pack-5", credits: 5, priceMinor: 5900, active: false });
    expect(await billing.creditPacks()).toEqual([
      { id: "pack-12", credits: 12, priceMinor: 11900 },
    ]);
    expect((await plans.creditPacks()).map((pack) => pack.id)).toEqual(["pack-5", "pack-12"]);
  });

  it("reads an Account's Override and whether a spend was refunded", async () => {
    const amina = await parent("amina@example.com");
    expect(await billing.override(amina)).toBeNull();
    await billing.setOverride(amina, { childProfileCap: 3 }, "twins");
    expect(await billing.override(amina)).toEqual({
      features: { childProfileCap: 3 },
      reason: "twins",
    });

    const spent = await billing.spend(amina, 1, "story");
    if (spent.kind !== "spent") throw new Error("not spent");
    expect(await billing.refunded(spent.spendId)).toBe(false);
    await billing.refund(spent.spendId, "failed");
    expect(await billing.refunded(spent.spendId)).toBe(true);
  });
});
