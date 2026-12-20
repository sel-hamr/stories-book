import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password do not match.",
  EMAIL_NOT_VERIFIED: "Please verify your email first. We just sent you a new link.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
  PASSWORD_TOO_LONG: "That password is too long.",
  INVALID_EMAIL: "That email address does not look right.",
  INVALID_TOKEN: "This link is no longer valid. Ask for a new one.",
  TOKEN_EXPIRED: "This link has expired. Ask for a new one.",
  USER_ALREADY_EXISTS: "An Account already uses this email.",
};

/** A Parent-facing sentence for a Better Auth error code. */
export function authErrorMessage(error: { code?: string; message?: string } | null): string {
  if (!error) return "";
  return (error.code && MESSAGES[error.code]) || "Something went wrong. Please try again.";
}
