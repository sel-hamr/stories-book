import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeAi } from "../../ai/testing";
import { createBilling, createSubscriptions } from "../../billing/index";
import { createChildren } from "../../children/index";
import { createFakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail } from "../../email/testing";
import { createLibrary } from "../../library/index";
import { createFakeStorage } from "../../storage/testing";
import { createStories } from "../../stories/index";
import { adminAccess } from "../accounts";
import { devLoginEnabled, listTestAccounts, seedTestAccounts } from "../dev-login";
import { createIdentity, type Identity } from "../index";
import { BASE_URL, createBrowser } from "./browser";

describe("dev-login: sign in as a seeded test Account without a password", () => {
  let database: TestDatabase;
  let identity: Identity;

  beforeEach(async () => {
    database = await createTestDatabase();
    identity = createIdentity({
      db: database.db,
      email: createFakeEmail(),
      baseURL: BASE_URL,
      secret: "test-secret-that-is-long-enough-for-better-auth",
    });
    vi.stubEnv("DEV_LOGIN", "true");
    vi.stubEnv("NODE_ENV", "development");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await database.close();
  });

  it("lists the seeded test Accounts with their name and role", async () => {
    expect(await listTestAccounts(database.db)).toEqual([]);
    await seedTestAccounts(database.db);
    await seedTestAccounts(database.db);
    expect(await listTestAccounts(database.db)).toEqual([
      { email: "parent@test.storiesbook.local", name: "Test Parent", role: "FreeParent" },
      { email: "pro@test.storiesbook.local", name: "Test Pro Parent", role: "ProParent" },
      {
        email: "public@test.storiesbook.local",
        name: "Test Public Parent",
        role: "PublicParent",
      },
      { email: "admin@test.storiesbook.local", name: "Test Admin", role: "Admin" },
    ]);
  });

  it("the test Admin opens the admin panel straight away, 2FA on", async () => {
    await seedTestAccounts(database.db);
    await seedTestAccounts(database.db);
    const browser = createBrowser(identity);
    await browser.post("/dev-login/sign-in", { email: "admin@test.storiesbook.local" });
    expect(await adminAccess(database.db, identity, browser.headers())).toMatchObject({
      kind: "admin",
      admin: { email: "admin@test.storiesbook.local" },
    });
    const parent = createBrowser(identity);
    await parent.post("/dev-login/sign-in", { email: "parent@test.storiesbook.local" });
    expect(await adminAccess(database.db, identity, parent.headers())).toEqual({
      kind: "not-admin",
    });
  });

  it("the Pro Parent is on Pro with 8 Plan Credits, a card Subscription and two Child Profiles", async () => {
    await seedTestAccounts(database.db);
    await seedTestAccounts(database.db);
    const browser = createBrowser(identity);
    await browser.post("/dev-login/sign-in", { email: "pro@test.storiesbook.local" });
    const id = await browser.signedInId();
    if (!id) throw new Error("not signed in");

    const clock = createFakeClock();
    const billing = createBilling({ db: database.db, clock });
    const children = createChildren({ db: database.db, clock, billing });
    expect((await billing.entitlements(id)).plan.id).toBe("pro");
    expect(await billing.balance(id)).toEqual({ plan: 8, pack: 0, total: 8 });
    expect(await createSubscriptions({ db: database.db, clock }).of(id)).toMatchObject({
      period: "monthly",
      method: "card",
      cancelAtPeriodEnd: false,
    });
    expect(await children.list(id)).toMatchObject([
      { firstName: "Yasmine", readOnly: false },
      { firstName: "Ilyas", readOnly: false },
    ]);
  });

  it("the Free Parent is on Free with its welcome Credits and one Child Profile", async () => {
    await seedTestAccounts(database.db);
    await seedTestAccounts(database.db);
    const browser = createBrowser(identity);
    await browser.post("/dev-login/sign-in", { email: "parent@test.storiesbook.local" });
    const id = await browser.signedInId();
    if (!id) throw new Error("not signed in");

    const clock = createFakeClock();
    const billing = createBilling({ db: database.db, clock });
    const children = createChildren({ db: database.db, clock, billing });
    expect((await billing.entitlements(id)).plan.id).toBe("free");
    expect(await billing.balance(id)).toEqual({ plan: 2, pack: 0, total: 2 });
    expect(await children.list(id)).toMatchObject([{ firstName: "Adam", readOnly: false }]);
  });

  it("the Public Parent's Stories are in the public library with Pseudonyms, seeded once", async () => {
    const storage = createFakeStorage();
    await seedTestAccounts(database.db, storage);
    await seedTestAccounts(database.db, storage);
    const browser = createBrowser(identity);
    await browser.post("/dev-login/sign-in", { email: "public@test.storiesbook.local" });
    expect(await browser.signedInId()).toBeTruthy();

    const clock = createFakeClock();
    const billing = createBilling({ db: database.db, clock });
    const children = createChildren({ db: database.db, clock, billing });
    const stories = createStories({
      db: database.db,
      clock,
      billing,
      children,
      ai: createFakeAi(),
      storage,
      email: createFakeEmail(),
      appUrl: "http://localhost",
    });
    const library = createLibrary({ db: database.db, clock, storage, stories, children });
    const { cards } = await library.browse({});
    expect(cards.map((card) => [card.language, card.chapters])).toEqual([
      ["ar", 1],
      ["fr", 1],
      ["en", 2],
    ]);
    expect(cards.flatMap((card) => card.starring)).not.toContain("Sara");
    expect(cards.map((card) => card.title).join(" ")).not.toMatch(/Sara|Nabil/);
  });

  it("signs in as a test Account with no password", async () => {
    await seedTestAccounts(database.db);
    const [account] = await listTestAccounts(database.db);
    const browser = createBrowser(identity);
    const response = await browser.post("/dev-login/sign-in", { email: account?.email });
    expect(response.status).toBe(200);
    expect(await browser.signedInEmail()).toBe(account?.email);
  });

  it("refuses an email that is not a seeded test Account", async () => {
    await seedTestAccounts(database.db);
    const browser = createBrowser(identity);
    await browser.post("/sign-up/email", {
      name: "Amina",
      email: "amina@example.com",
      password: "first-password-1",
    });
    const response = await browser.post("/dev-login/sign-in", { email: "amina@example.com" });
    expect(response.status).toBe(404);
    expect(await browser.signedInEmail()).toBeNull();
  });

  it("is on with DEV_LOGIN=true outside production, off otherwise", () => {
    expect(devLoginEnabled({ DEV_LOGIN: "true", NODE_ENV: "development" })).toBe(true);
    expect(devLoginEnabled({ DEV_LOGIN: "false", NODE_ENV: "development" })).toBe(false);
    expect(devLoginEnabled({ NODE_ENV: "development" })).toBe(false);
    expect(devLoginEnabled({ DEV_LOGIN: "true", NODE_ENV: "production" })).toBe(false);
  });

  // The sign-in route reads the real process env, so these two stub it.
  it("the route is off unless DEV_LOGIN=true", async () => {
    vi.stubEnv("DEV_LOGIN", "");
    await seedTestAccounts(database.db);
    const browser = createBrowser(identity);
    const response = await browser.post("/dev-login/sign-in", {
      email: "parent@test.storiesbook.local",
    });
    expect(response.status).toBe(404);
    expect(await browser.signedInEmail()).toBeNull();
  });

  it("the route is refused in production even with DEV_LOGIN=true", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await seedTestAccounts(database.db);
    const browser = createBrowser(identity);
    const response = await browser.post("/dev-login/sign-in", {
      email: "parent@test.storiesbook.local",
    });
    expect(response.status).toBe(404);
    expect(await browser.signedInEmail()).toBeNull();
  });
});
