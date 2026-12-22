// Marks the sessions opened or confirmed with a second factor, so the admin panel can tell a
// password-only session from one that passed TOTP (or a backup code).
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { inArray } from "drizzle-orm";
import type { Database } from "../../db/index";
import { authSession } from "../../db/schema";

const VERIFY_PATHS = new Set(["/two-factor/verify-totp", "/two-factor/verify-backup-code"]);

/** Marks a session as passed through a second factor. */
export async function markSecondFactor(db: Database, tokens: string[]): Promise<void> {
  if (tokens.length === 0) return;
  await db
    .update(authSession)
    .set({ twoFactorVerified: true })
    .where(inArray(authSession.token, tokens));
}

export function secondFactorProof(db: Database) {
  return {
    id: "second-factor-proof",
    hooks: {
      after: [
        {
          matcher: (context) => VERIFY_PATHS.has(context.path ?? ""),
          handler: createAuthMiddleware(async (ctx) => {
            const returned = ctx.context.returned as { token?: unknown } | undefined;
            // A wrong code answers with an error and proves nothing.
            if (!returned || returned instanceof Error || typeof returned.token !== "string")
              return;
            const tokens = [returned.token, ctx.context.newSession?.session.token];
            await markSecondFactor(
              db,
              tokens.filter((token): token is string => typeof token === "string"),
            );
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
