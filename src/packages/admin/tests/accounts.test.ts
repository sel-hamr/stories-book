import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createConsents } from "../../consents/index";
import { createAccounts } from "../../identity/accounts";
import { createStoryRecords } from "../../stories/records";
import { accountTarget } from "../index";
import { type AdminWorld, createAdminWorld } from "./world";

describe("admin: Accounts, with every action in the audit log", () => {
  let world: AdminWorld;

  beforeEach(async () => {
    world = await createAdminWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a Credits gift needs a reason and behaves like Pack Credits", async () => {
    const { admin, sara, billing } = world;
    const amina = await world.parent("Amina");

    expect(await admin.giftCredits(sara, amina, 5, " ")).toEqual({ kind: "reason-required" });
    expect(await admin.giftCredits(sara, amina, 0, "sorry")).toEqual({ kind: "invalid" });
    expect(await admin.giftCredits(sara, amina, 5, "Sorry for the slow Story")).toEqual({
      kind: "done",
    });
    expect(await billing.balance(amina)).toEqual({ plan: 2, pack: 5, total: 7 });

    const [entry] = await admin.auditLog({ target: accountTarget(amina) });
    expect(entry).toMatchObject({
      actorId: sara.id,
      actorEmail: sara.email,
      action: "credits.gift",
      before: { plan: 2, pack: 0, total: 2 },
      after: { plan: 2, pack: 5, total: 7 },
      reason: "Sorry for the slow Story",
      createdAt: world.clock.now(),
    });
  });

  it("an Override needs a reason, changes entitlements and is logged before/after", async () => {
    const { admin, sara, billing } = world;
    const amina = await world.parent("Amina");

    expect(await admin.setOverride(sara, amina, { childProfileCap: 3 }, "")).toEqual({
      kind: "reason-required",
    });
    expect(await admin.setOverride(sara, amina, { childProfileCap: 3 }, "Twins")).toEqual({
      kind: "done",
    });
    expect((await billing.entitlements(amina)).childProfileCap).toBe(3);

    await admin.setOverride(sara, amina, {}, "Back to the Plan");
    expect((await billing.entitlements(amina)).childProfileCap).toBe(1);
    const log = await admin.auditLog({ target: accountTarget(amina) });
    expect(log.map((entry) => [entry.action, entry.before, entry.after])).toEqual([
      ["override.set", { features: { childProfileCap: 3 }, reason: "Twins" }, null],
      ["override.set", null, { features: { childProfileCap: 3 }, reason: "Twins" }],
    ]);
  });

  it("a ban needs a reason, suspends the Subscription and is lifted the same way", async () => {
    const { admin, sara, subscriptions, billing, clock } = world;
    const amina = await world.parent("Amina");
    const pro = await billing.publishedVersion("pro");
    await subscriptions.activate({
      accountId: amina,
      planVersionId: pro.id,
      period: "monthly",
      reference: "SB-1",
      amountMinor: 9900,
      locale: "en",
    });

    expect(await admin.setBanned(sara, amina, true, "")).toEqual({ kind: "reason-required" });
    expect(await admin.setBanned(sara, amina, true, "Abusive prompts")).toEqual({ kind: "done" });
    expect((await admin.account(amina))?.account.banned).toBe(true);
    // Suspended: no renewal charge and no downgrade while banned, nothing refunded.
    clock.advance({ days: 40 });
    expect(await subscriptions.due()).toEqual([]);
    expect((await billing.entitlements(amina)).plan.id).toBe("pro");

    expect(await admin.setBanned(sara, amina, false, "")).toEqual({ kind: "done" });
    expect((await admin.account(amina))?.account.banned).toBe(false);
    expect((await subscriptions.due()).length).toBeGreaterThan(0);
    const actions = (await admin.auditLog({ target: accountTarget(amina) })).map(
      (entry) => entry.action,
    );
    expect(actions).toEqual(["account.unban", "account.ban"]);
  });

  it("an Admin grants and revokes admin on others, never themselves, logged", async () => {
    const { admin, sara } = world;
    const omar = await world.parent("Omar");
    expect(await admin.setAdmin(sara, omar, true)).toEqual({ kind: "done" });
    expect(await admin.setAdmin(sara, sara.id, false)).toEqual({ kind: "self" });
    expect((await admin.account(omar))?.account.admin).toBe(true);
    expect((await admin.auditLog())[0]).toMatchObject({
      action: "admin.grant",
      target: accountTarget(omar),
      before: { admin: false },
      after: { admin: true },
    });
  });

  it("sees only the metadata of a private Story: title, status, date, Credits", async () => {
    const amina = await world.parent("Amina");
    const storyId = await world.story(amina);

    const view = await world.admin.account(amina);
    expect(view?.stories).toEqual([
      {
        id: storyId,
        seriesId: expect.any(String),
        chapter: 1,
        title: "Adam and the Moon",
        status: "ready",
        credits: 1,
        createdAt: world.clock.now(),
      },
    ]);
    const shown = JSON.stringify(view);
    expect(shown).not.toContain("Page 1.");
    expect(shown).not.toContain("Adam visits the Moon");
    expect(shown).not.toContain('Adam"');
  });

  it("deletes an Account and everything it owns; consents and the audit log stay", async () => {
    const { admin, sara, storage, database } = world;
    const amina = await world.parent("Amina");
    await world.story(amina);
    expect(storage.keys().length).toBeGreaterThan(0);
    const consents = createConsents({ db: database.db, clock: world.clock });
    const given = await consents.list(amina);
    expect(given.length).toBeGreaterThan(0);

    expect(await admin.deleteAccount(sara, amina, "Asked by email")).toEqual({ kind: "done" });
    expect(storage.keys()).toEqual([]);
    expect(await admin.account(amina)).toBeNull();
    expect(await world.stories.list(amina)).toEqual([]);
    expect(await admin.lookup("amina")).toEqual([]);
    expect(await consents.list(amina)).toEqual(given);
    const [entry] = await admin.auditLog();
    expect(entry).toMatchObject({ action: "account.delete", reason: "Asked by email" });
    // Kept forever, so it names the Account by id only.
    expect(JSON.stringify(entry)).not.toContain("amina@example.com");
  });

  it("a Parent deletes their own Account the same way", async () => {
    const amina = await world.parent("Amina");
    await world.story(amina);
    const records = createStoryRecords({
      db: world.database.db,
      billing: world.billing,
      storage: world.storage,
    });
    const accounts = createAccounts({
      db: world.database.db,
      content: { purge: (id) => records.purgeFiles(id) },
    });
    expect(await accounts.removeOwn(amina)).toEqual({ kind: "done" });
    expect(world.storage.keys()).toEqual([]);
    expect(await world.admin.account(amina)).toBeNull();

    // An Admin can't: another Admin revokes admin first, so one always remains.
    expect(await accounts.removeOwn(world.sara.id)).toEqual({ kind: "done" });
    const omar = await world.parent("Omar");
    await accounts.grantFirstAdmin("omar@example.com");
    expect(await accounts.removeOwn(omar)).toEqual({ kind: "admin" });
    expect(await world.admin.account(omar)).not.toBeNull();
  });

  it("finds Accounts by exact email for a migration", async () => {
    const amina = await world.parent("Amina");
    const omar = await world.parent("Omar");
    expect(
      await world.admin.accountIdsByEmail([" AMINA@example.com", "omar@example.com", "x@y.z"]),
    ).toEqual(expect.arrayContaining([amina, omar]));
    expect(await world.admin.accountIdsByEmail(["amina"])).toEqual([]);
  });
});
