import type { Email } from "./email";

/** Development Email adapter: prints each message (with its links) to the server console. */
export function createConsoleEmail(log: (line: string) => void = console.info): Email {
  return {
    async send(message) {
      log(`[email] to ${message.to}: ${message.subject}\n${message.text ?? message.html}\n`);
    },
  };
}
