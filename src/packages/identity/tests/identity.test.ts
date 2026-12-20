import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import { createIdentity, type Identity } from "../index";
import { BASE_URL, createBrowser, latestLink } from "./browser";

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
    const browser = createBrowser(identity);
    await browser.post("/sign-up/email", { ...PARENT, callbackURL: "/account" });
    await browser.get(latestLink(email, PARENT.email, /verify/i));
    return browser;
  }

  it("signs up, refuses sign in until the email is verified, then signs in", async () => {
    const browser = createBrowser(identity);
    const signUp = await browser.post("/sign-up/email", { ...PARENT, callbackURL: "/account" });
    expect(signUp.status).toBe(200);
    expect(await browser.signedInEmail()).toBeNull();

    const early = await browser.post("/sign-in/email", { ...PARENT, callbackURL: "/account" });
    expect(early.status).toBe(403);

    const verify = await browser.get(latestLink(email, PARENT.email, /verify/i));
    expect(verify.status).toBe(302);
    expect(verify.headers.get("location")).toBe("/account");

    const fresh = createBrowser(identity);
    const signIn = await fresh.post("/sign-in/email", PARENT);
    expect(signIn.status).toBe(200);
    expect(await fresh.signedInEmail()).toBe(PARENT.email);
  });

  it("signs the Account in when the verification link is followed", async () => {
    const browser = await signUpAndVerify();
    expect(await browser.signedInEmail()).toBe(PARENT.email);
  });

  it("refuses a wrong password", async () => {
    await signUpAndVerify();
    const response = await createBrowser(identity).post("/sign-in/email", {
      email: PARENT.email,
      password: "not-the-password",
    });
    expect(response.status).toBe(401);
  });

  it("resets a forgotten password from the emailed link", async () => {
    await signUpAndVerify();
    const browser = createBrowser(identity);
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

    const old = await createBrowser(identity).post("/sign-in/email", PARENT);
    expect(old.status).toBe(401);
    const renewed = createBrowser(identity);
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

    const fresh = createBrowser(identity);
    await fresh.post("/sign-in/email", { email: newEmail, password: PARENT.password });
    expect(await fresh.signedInEmail()).toBe(newEmail);
  });

  it("does not create an Account twice for the same email", async () => {
    await signUpAndVerify();
    await createBrowser(identity).post("/sign-up/email", { ...PARENT, password: "other-pass-3" });
    const response = await createBrowser(identity).post("/sign-in/email", {
      email: PARENT.email,
      password: "other-pass-3",
    });
    expect(response.status).toBe(401);
  });
});
