// Email adapter entry point. Production sends through Resend.
export type { Email, EmailMessage } from "./lib/email";
export type { LinkEmail } from "./lib/link-email";
export { escapeHtml, linkEmail } from "./lib/link-email";
export type { ResendConfig } from "./lib/resend";
export { createResendEmail, emailFromEnv } from "./lib/resend";
