import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type AdminWorld, createAdminWorld } from "./world";

const DAY = 86_400_000;

describe("admin: Plans, catalogues, failed Generations and the dashboard", () => {
  let world: AdminWorld;

  beforeEach(async () => {
    world = await createAdminWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("publishes a dearer Plan Version: Parents are emailed and moved 30 days later", async () => {
    const { admin, sara, billing, email, clock } = world;
    const amina = await world.parent("Amina");
    const omar = await world.parent("Omar");

    await admin.saveDraft(sara, "free", { priceMonthlyMinor: 2900, childProfileCap: 2 });
    const published = await admin.publishPlan(sara, "free");
    if (published.kind !== "published") throw new Error("not published");
    const target = published.version.id;

    expect(await admin.previewMigration([amina, omar], target)).toEqual({
      affected: 2,
      priceIncrease: true,
    });
    const effectiveAt = new Date(clock.now().getTime() + 30 * DAY);
    const migrated = await admin.migrate(sara, [amina], target);
    expect(migrated).toMatchObject({
      kind: "migrated",
      immediate: [],
      scheduled: [{ accountId: amina }],
    });

    const [notice] = email.sentTo("amina@example.com").filter((m) => /prix/i.test(m.subject));
    // In French, the default language when the Parent never paid.
    expect(notice?.text).toContain("29");
    expect(notice?.text).toContain("Free");
    expect(email.sentTo("omar@example.com")).toEqual([]);

    clock.advance({ days: 30 });
    expect(await admin.runDue()).toEqual({ migrationsApplied: 1 });
    expect((await billing.entitlements(amina)).childProfileCap).toBe(2);
    expect((await billing.entitlements(omar)).childProfileCap).toBe(1);

    const log = await admin.auditLog();
    expect(log.map((entry) => entry.action)).toEqual([
      "plan.migrate",
      "plan.publish",
      "plan.draft",
    ]);
    // A new draft has no before; editing it again would log the previous draft.
    expect(log[2]).toMatchObject({ before: null, after: { version: 2, priceMonthlyMinor: 2900 } });
    expect((await admin.auditLog())[0]).toMatchObject({
      after: {
        planVersionId: target,
        immediate: [],
        scheduled: [{ accountId: amina, effectiveAt: effectiveAt.toISOString() }],
      },
    });
  });

  it("tells a yearly Pro Parent the new yearly price, in the language they paid in", async () => {
    const { admin, sara, billing, subscriptions, email } = world;
    const amina = await world.parent("Amina");
    const pro = await billing.publishedVersion("pro");
    await subscriptions.activate({
      accountId: amina,
      planVersionId: pro.id,
      period: "yearly",
      reference: "SB-Y",
      amountMinor: 99000,
      locale: "en",
    });
    await admin.saveDraft(sara, "pro", { priceYearlyMinor: 119000 });
    const published = await admin.publishPlan(sara, "pro");
    if (published.kind !== "published") throw new Error("not published");

    const migrated = await admin.migrate(sara, [amina], published.version.id);
    expect(migrated).toMatchObject({
      scheduled: [{ accountId: amina, period: "yearly", fromMinor: 99000, toMinor: 119000 }],
    });
    const [notice] = email.sentTo("amina@example.com");
    expect(notice?.subject).toMatch(/Pro Plan price changes/);
    expect(notice?.text).toMatch(/1,190\.00 a year/);
    expect(notice?.text).toMatch(/990\.00/);
  });

  it("edits Credit costs and Credit Packs, logged", async () => {
    const { admin, sara, billing } = world;
    expect(await admin.setCreditCost(sara, "story-long", 3)).toEqual({ kind: "done" });
    expect(await billing.costOf(["story-long"])).toBe(3);
    expect(await admin.setCreditCost(sara, "story-long", -2)).toEqual({ kind: "invalid" });

    await admin.saveCreditPack(sara, {
      id: "pack-10",
      credits: 10,
      priceMinor: 9900,
      active: true,
    });
    expect((await billing.creditPacks()).map((pack) => pack.id)).toEqual(["pack-5", "pack-10"]);
    expect(
      (await admin.auditLog()).map((entry) => [entry.action, entry.before, entry.after]),
    ).toEqual([
      ["credit-pack.save", null, { id: "pack-10", credits: 10, priceMinor: 9900, active: true }],
      ["credit-cost.set", { credits: 2 }, { credits: 3 }],
    ]);
  });

  it("edits the catalogue: what an Admin adds appears in Story creation", async () => {
    const { admin, sara, stories } = world;
    const amina = await world.parent("Amina");
    const labels = { fr: "Calme", en: "Calm", ar: "هادئة" };
    expect(
      await admin.saveCatalogueItem(sara, { kind: "tone", id: "calm", labels, prompt: "calm" }),
    ).toEqual({
      kind: "saved",
    });
    await admin.setCatalogueItemActive(sara, "tone", "funny", false);

    const { tones } = await stories.choices(amina);
    expect(tones.map((tone) => tone.id)).toEqual(["adventure", "bedtime", "learning", "calm"]);
    expect((await admin.auditLog()).map((entry) => entry.action)).toEqual([
      "catalogue.retire",
      "catalogue.save",
    ]);
  });

  it("lists failed Generations and refunds one that wasn't, once", async () => {
    const { admin, sara, billing } = world;
    const amina = await world.parent("Amina");
    const failedId = await world.story(amina, { fail: true });
    await world.story(amina);

    const [failed] = await admin.failedGenerations();
    expect(failed).toMatchObject({
      id: failedId,
      accountId: amina,
      status: "failed",
      refunded: true,
    });
    // Generation already refunded it automatically: no second refund.
    expect(await admin.refundGeneration(sara, failedId)).toEqual({ kind: "already-refunded" });
    expect(await billing.balance(amina)).toMatchObject({ total: 1 });
  });

  it("refunds a failed Generation whose automatic refund was lost, logged", async () => {
    const { admin, sara, billing } = world;
    const amina = await world.parent("Amina");
    const storyId = await world.story(amina, { crashBeforeRefund: true });
    expect(await billing.balance(amina)).toMatchObject({ total: 1 });
    expect((await admin.failedGenerations())[0]).toMatchObject({ id: storyId, refunded: false });

    expect(await admin.refundGeneration(sara, storyId)).toEqual({ kind: "done" });
    expect(await billing.balance(amina)).toMatchObject({ total: 2 });
    expect((await admin.failedGenerations())[0]?.refunded).toBe(true);
    expect(await admin.refundGeneration(sara, storyId)).toEqual({ kind: "already-refunded" });
    expect((await admin.auditLog())[0]).toMatchObject({
      action: "generation.refund",
      target: `story:${storyId}`,
    });
  });

  it("dashboard: sign-ups, Stories generated, failure rate and AI cost per period", async () => {
    const { admin, clock } = world;
    const amina = await world.parent("Amina");
    await world.story(amina);
    await world.story(amina, { fail: true });
    clock.advance({ days: 10 });
    await world.parent("Omar");
    await world.story(amina);

    const week = await admin.dashboard("7d");
    expect(week.signUps).toEqual({ total: 1, trend: [0, 0, 0, 0, 0, 0, 1] });
    expect(week.storiesGenerated.total).toBe(1);
    expect(week.failureRate.total).toBe(0);

    const month = await admin.dashboard("30d");
    expect(month.signUps.total).toBe(3);
    expect(month.storiesGenerated.total).toBe(2);
    expect(month.failureRate.total).toBeCloseTo(1 / 3);
    expect(month.aiCostUsd.trend).toHaveLength(30);
    expect(month.aiCostUsd.total).toBeGreaterThan(0);

    expect(month.commerce).toEqual({
      activePro: 0,
      pendingPayments: 0,
      revenueMinorByMethod: { card: 0, youcanpay: 0, transfer: 0 },
    });

    const year = await admin.dashboard("12m");
    expect(year.signUps.trend).toHaveLength(12);
    expect(year.signUps.trend.at(-1)).toBe(3);
  });
});
