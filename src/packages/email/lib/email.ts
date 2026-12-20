export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/** Email adapter: the only way the domain sends email. */
export interface Email {
  send(message: EmailMessage): Promise<void>;
}
