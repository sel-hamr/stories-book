import type { Email, EmailMessage } from "./email";

export interface FakeEmail extends Email {
  /** Every message sent, oldest first. */
  readonly sent: readonly EmailMessage[];
  /** Messages sent to one address, oldest first. */
  sentTo(address: string): EmailMessage[];
}

export function createFakeEmail(): FakeEmail {
  const sent: EmailMessage[] = [];
  return {
    sent,
    async send(message) {
      sent.push({ ...message });
    },
    sentTo: (address) => sent.filter((message) => message.to === address),
  };
}
