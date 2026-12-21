import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Billing, createBilling } from "../../billing/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { type Children, createChildren } from "../index";

const START = new Date("2026-06-01T09:00:00Z");
const ADAM = { firstName: "Adam", birthDate: "2020-04-12", preferences: "dinosaurs, the sea" };
const YASMINE = { firstName: "Yasmine", birthDate: "2019-01-30", preferences: "stars" };

describe("children: Child Profiles within the Plan's cap", () => {
  let database: TestDatabase;
  let clock: FakeClock;
  let billing: Billing;
  let children: Children;
  let accountId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    clock = createFakeClock(START);
    billing = createBilling({ db: database.db, clock });
    children = createChildren({ db: database.db, clock, billing });
    accountId = crypto.randomUUID();
    await database.db.insert(authUser).values({ id: accountId, name: "Amina", email: "a@b.c" });
    await billing.enroll(accountId);
  });

  afterEach(async () => {
    await database.close();
  });

  async function create(input: typeof ADAM) {
    const result = await children.create(accountId, input);
    if (result.kind !== "created") throw new Error(`not created: ${result.kind}`);
    clock.advance({ minutes: 1 });
    return result.profile;
  }

  it("a Parent adds a Child Profile and sees it listed", async () => {
    const adam = await create({ ...ADAM, firstName: "  Adam " });

    expect(await children.list(accountId)).toEqual([
      { id: adam.id, ...ADAM, readOnly: false, createdAt: START, updatedAt: START },
    ]);
  });

  it("a Free Parent can't add a second Child Profile", async () => {
    await create(ADAM);

    expect(await children.create(accountId, YASMINE)).toEqual({ kind: "cap-reached", cap: 1 });
    expect(await children.list(accountId)).toHaveLength(1);
  });

  it("refuses a Child Profile without a first name or with a birth date in the future", async () => {
    expect(await children.create(accountId, { ...ADAM, firstName: " " })).toEqual({
      kind: "invalid",
      field: "firstName",
    });
    expect(await children.create(accountId, { ...ADAM, birthDate: "2027-01-01" })).toEqual({
      kind: "invalid",
      field: "birthDate",
    });
    expect(await children.create(accountId, { ...ADAM, birthDate: "2020-02-31" })).toEqual({
      kind: "invalid",
      field: "birthDate",
    });
  });

  it("a Parent edits a Child Profile", async () => {
    const adam = await create(ADAM);

    const result = await children.update(accountId, adam.id, { ...ADAM, preferences: "trains" });

    expect(result).toEqual({ kind: "updated" });
    expect((await children.list(accountId))[0]).toMatchObject({
      preferences: "trains",
      updatedAt: new Date("2026-06-01T09:01:00Z"),
    });
  });

  it("a Parent deletes a Child Profile, then can add another", async () => {
    const adam = await create(ADAM);

    expect(await children.remove(accountId, adam.id)).toEqual({ kind: "removed" });
    expect(await children.list(accountId)).toEqual([]);
    expect((await children.create(accountId, YASMINE)).kind).toBe("created");
  });

  it("another Account's Child Profile can't be seen, edited or deleted", async () => {
    const adam = await create(ADAM);
    const otherId = crypto.randomUUID();
    await database.db.insert(authUser).values({ id: otherId, name: "Other", email: "o@b.c" });
    await billing.enroll(otherId);

    expect(await children.list(otherId)).toEqual([]);
    expect(await children.update(otherId, adam.id, YASMINE)).toEqual({ kind: "not-found" });
    expect(await children.remove(otherId, adam.id)).toEqual({ kind: "not-found" });
    expect(await children.canStar(otherId, [adam.id])).toBe(false);
  });

  it("profiles above the cap are read-only and can't star in new Stories", async () => {
    await billing.setOverride(accountId, { childProfileCap: 2 }, "support case");
    const adam = await create(ADAM);
    const yasmine = await create(YASMINE);
    expect(await children.canStar(accountId, [adam.id, yasmine.id])).toBe(true);

    // The cap drops back to Free's 1 (as after a downgrade): the newest profile is above it.
    await billing.setOverride(accountId, {}, "support case closed");

    expect(
      (await children.list(accountId)).map((child) => [child.firstName, child.readOnly]),
    ).toEqual([
      ["Adam", false],
      ["Yasmine", true],
    ]);
    expect(await children.update(accountId, yasmine.id, YASMINE)).toEqual({ kind: "read-only" });
    expect(await children.canStar(accountId, [yasmine.id])).toBe(false);
    expect(await children.canStar(accountId, [adam.id])).toBe(true);
    // A read-only profile can still be deleted.
    expect(await children.remove(accountId, yasmine.id)).toEqual({ kind: "removed" });
  });

  it("starring needs at least one profile", async () => {
    expect(await children.canStar(accountId, [])).toBe(false);
  });
});
