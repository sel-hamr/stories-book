import { createConsoleEmail } from "./console-email";
import type { Email } from "./email";

export interface ResendConfig {
  apiKey: string;
  /** Sender, e.g. `Stories Book <hello@example.com>`. */
  from: string;
  fetch?: typeof fetch;
}

const RESEND_URL = "https://api.resend.com/emails";

/** Production Email adapter: sends through the Resend REST API. */
export function createResendEmail(config: ResendConfig): Email {
  const send = config.fetch ?? fetch;
  return {
    async send(message) {
      const response = await send(RESEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: config.from, ...message }),
      });
      if (!response.ok) {
        throw new Error(`Resend refused the email (${response.status}): ${await response.text()}`);
      }
    },
  };
}

/**
 * The Resend adapter configured from RESEND_API_KEY and EMAIL_FROM.
 * Outside production, with no RESEND_API_KEY, emails are printed to the console instead.
 */
export function emailFromEnv(env: Partial<NodeJS.ProcessEnv> = process.env): Email {
  const apiKey = env.RESEND_API_KEY;
  const from = env.EMAIL_FROM;
  if (!apiKey && env.NODE_ENV !== "production") return createConsoleEmail();
  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY and EMAIL_FROM must be set to send email.");
  }
  return createResendEmail({ apiKey, from });
}
