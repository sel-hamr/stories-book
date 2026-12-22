import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import { type Accounts, adminAccess, createAccounts } from "../accounts";
import { createIdentity, type Identity } from "../index";
import { BASE_URL, createBrowser, latestLink } from "./browser";
import { totpCode } from "./totp";

const ENGLISH = { languages: "en" };
const ADMIN = { name: "Sara", email: "sara@example.com", password: "admin-password-1" };

describe("identity: Admins need TOTP 2FA; banned Accounts can't sign in", () => {
  let database: TestDatabase;
  let email: FakeEmail;
  let identity: Identity;
  let accounts: Accounts;

  beforeEach(async () => {
    database = await createTestDatabase();
    email = createFakeEmail();
    identity = createIdentity({
      db: database.db,
      email,
      baseURL: BASE_URL,
      secret: "test-secret-that-is-long-enough-for-better-auth",
    });
    accounts = createAccounts({ db: database.db });
  });

  afterEach(async () => {
    await database.close();
  });

  async function signUp(person = ADMIN) {
    const browser = createBrowser(identity, ENGLISH);
    await browser.post("/sign-up/email", { ...person, callbackURL: "/account" });
    await browser.get(latestLink(email, person.email, /verify/i));
    const id = await browser.signedInId();
    if (!id) throw new Error("not signed in");
    return { browser, id };
  }

  const access = (browser: ReturnType<typeof createBrowser>) =>
    adminAccess(database.db, identity, browser.headers());

  it("a Parent is not an Admin; a seeded Admin must set up TOTP before using the panel", async () => {
    const { browser, id } = await signUp();
    expect(await access(browser)).toEqual({ kind: "not-admin" });
    expect(await access(createBrowser(identity))).toEqual({ kind: "signed-out" });

    expect(await accounts.grantFirstAdmin(ADMIN.email)).toBe(true);
    expect(await access(browser)).toEqual({ kind: "setup-2fa", hasPassword: true });

    const enabled = await browser.post("/two-factor/enable", { password: ADMIN.password });
    const { totpURI, backupCodes } = (await enabled.json()) as {
      totpURI: string;
      backupCodes: string[];
    };
    expect(backupCodes.length).toBeGreaterThan(0);
    // Enabled but not confirmed with a code yet: still no panel.
    expect(await access(browser)).toEqual({ kind: "setup-2fa", hasPassword: true });

    const verified = await browser.post("/two-factor/verify-totp", { code: totpCode(totpURI) });
    expect(verified.status).toBe(200);
    expect(await access(browser)).toMatchObject({
      kind: "admin",
      admin: { id, email: ADMIN.email },
    });

    // Signing in again asks for the code; the password alone opens no session.
    const fresh = createBrowser(identity, ENGLISH);
    const signIn = await fresh.post("/sign-in/email", ADMIN);
    expect(await signIn.json()).toMatchObject({ twoFactorRedirect: true });
    expect(await access(fresh)).toEqual({ kind: "signed-out" });
    await fresh.post("/two-factor/verify-totp", { code: totpCode(totpURI) });
    expect(await access(fresh)).toMatchObject({ kind: "admin" });
  });

  it("a session opened before 2FA was set up must verify a code before the panel", async () => {
    const { browser } = await signUp();
    const other = createBrowser(identity, ENGLISH);
    await other.post("/sign-in/email", ADMIN);
    await accounts.grantFirstAdmin(ADMIN.email);
    const enabled = await browser.post("/two-factor/enable", { password: ADMIN.password });
    const { totpURI } = (await enabled.json()) as { totpURI: string };
    await browser.post("/two-factor/verify-totp", { code: totpCode(totpURI) });

    expect(await access(other)).toEqual({ kind: "verify-2fa" });
    await other.post("/two-factor/verify-totp", { code: "000000" });
    expect(await access(other)).toEqual({ kind: "verify-2fa" });
    await other.post("/two-factor/verify-totp", { code: totpCode(totpURI) });
    expect(await access(other)).toMatchObject({ kind: "admin" });
  });

  it("an Admin grants and revokes admin on others, never on themselves", async () => {
    const { id: sara } = await signUp();
    const { id: omar } = await signUp({ ...ADMIN, name: "Omar", email: "omar@example.com" });
    await accounts.grantFirstAdmin(ADMIN.email);
    // The first Admin is seeded once; later ones are granted by an Admin.
    expect(await accounts.grantFirstAdmin("omar@example.com")).toBe(false);

    expect(await accounts.setAdmin(sara, omar, true)).toEqual({ kind: "done" });
    expect((await accounts.get(omar))?.admin).toBe(true);
    expect(await accounts.setAdmin(sara, sara, false)).toEqual({ kind: "self" });
    expect(await accounts.setAdmin(omar, sara, false)).toEqual({ kind: "done" });
    expect((await accounts.get(sara))?.admin).toBe(false);
  });

  it("a ban signs the Account out and blocks sign-in until it is lifted", async () => {
    const { browser, id } = await signUp();
    await accounts.setBanned(id, true);
    expect(await browser.signedInEmail()).toBeNull();

    const blocked = await createBrowser(identity, ENGLISH).post("/sign-in/email", ADMIN);
    expect(blocked.status).toBe(403);
    expect(await blocked.json()).toMatchObject({ code: "ACCOUNT_BANNED" });

    await accounts.setBanned(id, false);
    const back = createBrowser(identity, ENGLISH);
    await back.post("/sign-in/email", ADMIN);
    expect(await back.signedInEmail()).toBe(ADMIN.email);
  });

  it("looks Accounts up by email or name", async () => {
    await signUp();
    await signUp({ ...ADMIN, name: "Omar", email: "omar@example.com" });
    expect((await accounts.lookup("OMAR")).map((account) => account.email)).toEqual([
      "omar@example.com",
    ]);
    expect(await accounts.lookup("sara@")).toMatchObject([
      { name: "Sara", admin: false, banned: false, twoFactorEnabled: false },
    ]);
  });
});
