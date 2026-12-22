import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";
import { eq } from "drizzle-orm";
import { createBilling } from "../../billing/index";
import { type Clock, systemClock } from "../../clock/index";
import type { Database } from "../../db/index";
import {
  authAccount,
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
} from "../../db/schema";
import type { Email } from "../../email/index";
import { DEFAULT_LOCALE, type Locale, localeOfHeaders } from "../../i18n/index";
import { devLogin } from "./dev-login";
import { approveEmailChangeMessage, resetPasswordMessage, verifyEmailMessage } from "./emails";
import { secondFactorProof } from "./second-factor";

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
  /** Stamps billing records (enrolment on sign-up). Defaults to the system clock. */
  clock?: Clock;
}

/**
 * Accounts: email+password with required email verification, password reset, email change
 * (approved from the old address, then verified from the new one) and Google sign-in. A new
 * Account is enrolled in billing on the Free Plan.
 */
export function createIdentity({
  db,
  email,
  baseURL,
  secret,
  google,
  clock = systemClock,
}: IdentityDependencies) {
  const billing = createBilling({ db, clock });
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
        twoFactor: authTwoFactor,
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
    // Every new Account (password or Google) joins the current Free Plan Version with its welcome Credits.
    // A banned Account gets no session, whatever the sign-in method.
    databaseHooks: {
      user: { create: { after: (user) => billing.enroll(user.id) } },
      session: {
        create: {
          before: async (session) => {
            const [user] = await db
              .select({ banned: authUser.banned })
              .from(authUser)
              .where(eq(authUser.id, session.userId));
            if (user?.banned) {
              throw new APIError("FORBIDDEN", {
                code: "ACCOUNT_BANNED",
                message: "This Account is banned.",
              });
            }
          },
        },
      },
    },
    plugins: [
      // TOTP with backup codes. Admins must set it up; Parents may.
      // A Google-only Admin has no password to confirm 2FA setup with.
      twoFactor({ issuer: "Stories Book", allowPasswordless: true }),
      secondFactorProof(db),
      // Always registered; the route refuses unless dev login is enabled (never in production).
      devLogin(db),
    ],
  });
}

export type Identity = ReturnType<typeof createIdentity>;
