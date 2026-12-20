import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Database } from "../../db/index";
import { authAccount, authSession, authUser, authVerification } from "../../db/schema";
import type { Email } from "../../email/index";
import { DEFAULT_LOCALE, type Locale, localeOfHeaders } from "../../i18n/index";
import { devLogin } from "./dev-login";
import { approveEmailChangeMessage, resetPasswordMessage, verifyEmailMessage } from "./emails";

// Account emails speak the language of the request that triggered them, like the pages do.
function localeOf(request: Request | undefined): Locale {
  return request ? localeOfHeaders(request.headers) : DEFAULT_LOCALE;
}

export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
}

export interface IdentityDependencies {
  db: Database;
  email: Email;
  /** Public origin of the app, e.g. `https://storiesbook.ma`. The handler lives under `/api/auth`. */
  baseURL: string;
  /** Signs sessions and email tokens. At least 32 random characters. */
  secret: string;
  /** Google sign-in is offered only when credentials are given. */
  google?: GoogleCredentials;
}

/**
 * Accounts: email+password with required email verification, password reset, email change
 * (approved from the old address, then verified from the new one) and Google sign-in.
 */
export function createIdentity({ db, email, baseURL, secret, google }: IdentityDependencies) {
  return betterAuth({
    appName: "Stories Book",
    baseURL,
    basePath: "/api/auth",
    secret,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: authUser,
        session: authSession,
        account: authAccount,
        verification: authVerification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }, request) =>
        email.send(
          resetPasswordMessage({ to: user.email, name: user.name, locale: localeOf(request) }, url),
        ),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }, request) =>
        email.send(
          verifyEmailMessage({ to: user.email, name: user.name, locale: localeOf(request) }, url),
        ),
    },
    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: ({ user, newEmail, url }, request) =>
          email.send(
            approveEmailChangeMessage(
              { to: user.email, name: user.name, locale: localeOf(request) },
              newEmail,
              url,
            ),
          ),
      },
    },
    socialProviders: google ? { google } : {},
    // Always registered; the route refuses unless dev login is enabled (never in production).
    plugins: [devLogin()],
  });
}

export type Identity = ReturnType<typeof createIdentity>;
