import { describe, expect, it } from "vitest";
import { createResendEmail, emailFromEnv } from "../index";
import { createFakeEmail } from "../testing";

describe("email adapter", () => {
  it("the fake collects sent messages per recipient", async () => {
    const email = createFakeEmail();
    await email.send({ to: "a@example.com", subject: "Hi", html: "<p>Hi</p>" });
    await email.send({ to: "b@example.com", subject: "Yo", html: "<p>Yo</p>" });
    expect(email.sent).toHaveLength(2);
    expect(email.sentTo("a@example.com")).toEqual([
      { to: "a@example.com", subject: "Hi", html: "<p>Hi</p>" },
    ]);
  });

  it("Resend sends from the configured sender with the API key", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const email = createResendEmail({
      apiKey: "re_test",
      from: "Stories Book <hello@example.com>",
      fetch: async (url, init) => {
        calls.push({ url: String(url), init: init ?? {} });
        return new Response("{}", { status: 200 });
      },
    });
    await email.send({ to: "a@example.com", subject: "Hi", html: "<p>Hi</p>" });
    expect(calls[0]?.url).toBe("https://api.resend.com/emails");
    expect(new Headers(calls[0]?.init.headers).get("Authorization")).toBe("Bearer re_test");
    expect(JSON.parse(String(calls[0]?.init.body))).toMatchObject({
      from: "Stories Book <hello@example.com>",
      to: "a@example.com",
    });
  });

  it("Resend surfaces a refused email as an error", async () => {
    const email = createResendEmail({
      apiKey: "re_test",
      from: "x@example.com",
      fetch: async () => new Response("bad sender", { status: 422 }),
    });
    await expect(email.send({ to: "a@example.com", subject: "s", html: "h" })).rejects.toThrow(
      "Resend refused the email (422): bad sender",
    );
  });

  it("refuses to send in production without credentials", () => {
    expect(() => emailFromEnv({ NODE_ENV: "production" })).toThrow("RESEND_API_KEY and EMAIL_FROM");
    expect(() => emailFromEnv({ NODE_ENV: "production", EMAIL_FROM: "x@example.com" })).toThrow(
      "RESEND_API_KEY and EMAIL_FROM",
    );
  });

  it("prints emails to the console outside production when Resend is not configured", async () => {
    const lines: string[] = [];
    const info = console.info;
    console.info = (line: string) => lines.push(line);
    try {
      await emailFromEnv({ NODE_ENV: "development" }).send({
        to: "a@example.com",
        subject: "Verify",
        html: "<p>x</p>",
        text: "Open http://localhost:3000/verify",
      });
    } finally {
      console.info = info;
    }
    expect(lines.join("\n")).toContain("http://localhost:3000/verify");
  });

  it("refuses a Resend key without a sender, even outside production", () => {
    expect(() => emailFromEnv({ NODE_ENV: "development", RESEND_API_KEY: "re_x" })).toThrow(
      "RESEND_API_KEY and EMAIL_FROM",
    );
  });
});
