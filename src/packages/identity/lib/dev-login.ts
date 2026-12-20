import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { inArray } from "drizzle-orm";
import * as z from "zod";
import type { Database } from "../../db/index";
import { authUser } from "../../db/schema";

/** What a test Account stands for in the Test accounts box. Later tickets add Admin, Pro Parent… */
export type TestAccountRole = "Parent";

export interface TestAccount {
  email: string;
  name: string;
  role: TestAccountRole;
}

// The seeded test Accounts. Emails live on a reserved domain so they never collide with real ones.
const TEST_ACCOUNTS: readonly TestAccount[] = [
  { email: "parent@test.storiesbook.local", name: "Test Parent", role: "Parent" },
];

type DevLoginEnv = Partial<Record<"DEV_LOGIN" | "NODE_ENV", string>>;

/** Dev login works only with DEV_LOGIN=true, and never in production whatever the env says. */
export function devLoginEnabled(env: DevLoginEnv = process.env): boolean {
  return env.DEV_LOGIN === "true" && env.NODE_ENV !== "production";
}

/** Creates the test Accounts that do not exist yet: verified, with no password. */
export async function seedTestAccounts(db: Database): Promise<void> {
  const now = new Date();
  await db
    .insert(authUser)
    .values(
      TEST_ACCOUNTS.map(({ email, name }) => ({
        id: crypto.randomUUID(),
        name,
        email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .onConflictDoNothing({ target: authUser.email });
}

/** The test Accounts present in the database, in catalogue order. */
export async function listTestAccounts(db: Database): Promise<TestAccount[]> {
  const rows = await db
    .select({ email: authUser.email })
    .from(authUser)
    .where(
      inArray(
        authUser.email,
        TEST_ACCOUNTS.map((account) => account.email),
      ),
    );
  const seeded = new Set(rows.map((row) => row.email));
  return TEST_ACCOUNTS.filter((account) => seeded.has(account.email));
}

/** Better Auth plugin: `POST /dev-login/sign-in { email }` signs in as a test Account. */
export function devLogin() {
  return {
    id: "dev-login",
    endpoints: {
      devLoginSignIn: createAuthEndpoint(
        "/dev-login/sign-in",
        { method: "POST", body: z.object({ email: z.string() }) },
        async (ctx) => {
          // Answer as if the route did not exist, so production never reveals it.
          if (!devLoginEnabled()) throw new APIError("NOT_FOUND");
          const isTestAccount = TEST_ACCOUNTS.some((account) => account.email === ctx.body.email);
          const found = isTestAccount
            ? await ctx.context.internalAdapter.findUserByEmail(ctx.body.email)
            : null;
          if (!found) throw new APIError("NOT_FOUND");
          const session = await ctx.context.internalAdapter.createSession(found.user.id);
          await setSessionCookie(ctx, { session, user: found.user });
          return ctx.json({ email: found.user.email });
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
