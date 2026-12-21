import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBilling } from "../../billing/index";
import { createFakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import { createIdentity, type Identity } from "../index";
import { BASE_URL, createBrowser, latestLink } from "./browser";

// An English-speaking browser, so emails match the English subjects below.
const ENGLISH = { languages: "en" };
const PARENT = { name: "Amina", email: "amina@example.com", password: "first-password-1" };

describe("identity: Accounts with Better Auth on Postgres", () => {
  let database: TestDatabase;
  let email: FakeEmail;
  let identity: Identity;

  beforeEach(async () => {
    database = await createTestDatabase();
    email = createFakeEmail();
    identity = createIdentity({
      db: database.db,
      email,
      baseURL: BASE_URL,
      secret: "test-secret-that-is-long-enough-for-better-auth",
    });
  });

  afterEach(async () => {
    await database.close();
  });

  async function signUpAndVerify() {
    const browser = createBrowser(identity, ENGLISH);
    await browser.post("/sign-up/email", { ...PARENT, callbackURL: "/account" });
    await browser.get(latestLink(email, PARENT.email, /verify/i));
    return browser;
  }

  it("signs up, refuses sign in until the email is verified, then signs in", async () => {
    const browser = createBrowser(identity, ENGLISH);
    const signUp = await browser.post("/sign-up/email", { ...PARENT, callbackURL: "/account" });
    expect(signUp.status).toBe(200);
    expect(await browser.signedInEmail()).toBeNull();

    const early = await browser.post("/sign-in/email", { ...PARENT, callbackURL: "/account" });
    expect(early.status).toBe(403);

    const verify = await browser.get(latestLink(email, PARENT.email, /verify/i));
    expect(verify.status).toBe(302);
    expect(verify.headers.get("location")).toBe("/account");

    const fresh = createBrowser(identity, ENGLISH);
    const signIn = await fresh.post("/sign-in/email", PARENT);
    expect(signIn.status).toBe(200);
    expect(await fresh.signedInEmail()).toBe(PARENT.email);
  });

  it("a new Account starts on Free with 2 welcome Credits", async () => {
    const browser = createBrowser(identity, ENGLISH);
    const signUp = await browser.post("/sign-up/email", { ...PARENT, callbackURL: "/account" });
    const { user } = (await signUp.json()) as { user: { id: string } };

    const billing = createBilling({ db: database.db, clock: createFakeClock() });
    expect(await billing.balance(user.id)).toEqual({ plan: 2, pack: 0, total: 2 });
    expect((await billing.entitlements(user.id)).plan).toEqual({
      id: "free",
      name: "Free",
      version: 1,
    });
  });

  it("signs the Account in when the verification link is followed", async () => {
    const browser = await signUpAndVerify();
    expect(await browser.signedInEmail()).toBe(PARENT.email);
  });

  it("refuses a wrong password", async () => {
    await signUpAndVerify();
    const response = await createBrowser(identity, ENGLISH).post("/sign-in/email", {
      email: PARENT.email,
      password: "not-the-password",
    });
    expect(response.status).toBe(401);
  });

  it("resets a forgotten password from the emailed link", async () => {
    await signUpAndVerify();
    const browser = createBrowser(identity, ENGLISH);
    await browser.post("/request-password-reset", {
      email: PARENT.email,
      redirectTo: "/reset-password",
    });

    const landing = await browser.get(latestLink(email, PARENT.email, /reset/i));
    const location = new URL(landing.headers.get("location") ?? "", BASE_URL);
    expect(location.pathname).toBe("/reset-password");
    const token = location.searchParams.get("token");

    const reset = await browser.post("/reset-password", {
      token,
      newPassword: "second-password-2",
    });
    expect(reset.status).toBe(200);

    const old = await createBrowser(identity, ENGLISH).post("/sign-in/email", PARENT);
    expect(old.status).toBe(401);
    const renewed = createBrowser(identity, ENGLISH);
    await renewed.post("/sign-in/email", { email: PARENT.email, password: "second-password-2" });
    expect(await renewed.signedInEmail()).toBe(PARENT.email);
  });

  it("changes email once the old address approves and the new address verifies", async () => {
    const browser = await signUpAndVerify();
    const newEmail = "amina.new@example.com";
    const request = await browser.post("/change-email", { newEmail, callbackURL: "/account" });
    expect(request.status).toBe(200);
    expect(await browser.signedInEmail()).toBe(PARENT.email);

    await browser.get(latestLink(email, PARENT.email, /approve/i));
    expect(await browser.signedInEmail()).toBe(PARENT.email);

    await browser.get(latestLink(email, newEmail, /verify/i));
    expect(await browser.signedInEmail()).toBe(newEmail);

    const fresh = createBrowser(identity, ENGLISH);
    await fresh.post("/sign-in/email", { email: newEmail, password: PARENT.password });
    expect(await fresh.signedInEmail()).toBe(newEmail);
  });

  it("sends account emails in the Parent's language, Arabic right to left", async () => {
    const browser = createBrowser(identity, { languages: "ar-MA,ar;q=0.9" });
    await browser.post("/sign-up/email", { ...PARENT, callbackURL: "/account" });

    const [verification] = email.sentTo(PARENT.email);
    expect(verification?.subject).toBe("أكّد بريدك الإلكتروني لـ Stories Book");
    expect(verification?.html).toContain('dir="rtl"');
    expect(verification?.html).toContain("IBM Plex Sans Arabic");
    expect(verification?.text).toContain("مرحبًا Amina،");
  });

  it("sends account emails in French by default", async () => {
    await createBrowser(identity).post("/sign-up/email", PARENT);
    expect(email.sentTo(PARENT.email)[0]?.subject).toBe("Confirmez votre e-mail pour Stories Book");
  });

  it("sends account emails in the language picked with the switch over the browser's", async () => {
    await signUpAndVerify();
    const browser = createBrowser(identity, { languages: "ar", cookies: { locale: "en" } });
    await browser.post("/request-password-reset", { email: PARENT.email });

    const reset = email.sentTo(PARENT.email).at(-1);
    expect(reset?.subject).toBe("Reset your Stories Book password");
    expect(reset?.html).toContain('dir="ltr"');
  });

  it("does not create an Account twice for the same email", async () => {
    await signUpAndVerify();
    await createBrowser(identity, ENGLISH).post("/sign-up/email", {
      ...PARENT,
      password: "other-pass-3",
    });
    const response = await createBrowser(identity, ENGLISH).post("/sign-in/email", {
      email: PARENT.email,
      password: "other-pass-3",
    });
    expect(response.status).toBe(401);
  });
});
