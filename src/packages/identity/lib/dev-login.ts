import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { and, eq, inArray } from "drizzle-orm";
import * as z from "zod";
import { createBilling } from "../../billing/index";
import { type ChildProfileInput, createChildren } from "../../children/index";
import { systemClock } from "../../clock/index";
import type { Database } from "../../db/index";
import { authSession, authUser } from "../../db/schema";
import { seedPublicStories } from "../../library/dev-seed";
import { seedProSubscription } from "../../payments/dev-seed";
import type { Storage } from "../../storage/index";

/** What a test Account stands for in the Test accounts box. */
export type TestAccountRole = "FreeParent" | "ProParent" | "PublicParent" | "Admin";

export interface TestAccount {
  email: string;
  name: string;
  role: TestAccountRole;
}

interface TestAccountSeed extends TestAccount {
  children: ChildProfileInput[];
}

// The seeded test Accounts. Emails live on a reserved domain so they never collide with real ones.
const TEST_ACCOUNTS: readonly TestAccountSeed[] = [
  {
    email: "parent@test.storiesbook.local",
    name: "Test Parent",
    role: "FreeParent",
    children: [{ firstName: "Adam", birthDate: "2020-04-12", preferences: "dinosaurs, the sea" }],
  },
  {
    email: "pro@test.storiesbook.local",
    name: "Test Pro Parent",
    role: "ProParent",
    children: [
      { firstName: "Yasmine", birthDate: "2019-01-30", preferences: "stars, horses" },
      { firstName: "Ilyas", birthDate: "2021-07-08", preferences: "trains, the moon" },
    ],
  },
  // On Pro, with three Public Stories (one a two-Chapter Series) made with the mock AI.
  {
    email: "public@test.storiesbook.local",
    name: "Test Public Parent",
    role: "PublicParent",
    children: [
      { firstName: "Sara", birthDate: "2019-05-14", preferences: "comets, painting" },
      { firstName: "Nabil", birthDate: "2020-10-02", preferences: "the sea, owls" },
    ],
  },
  // An Admin with 2FA on: dev login stands in for both the password and the TOTP code.
  { email: "admin@test.storiesbook.local", name: "Test Admin", role: "Admin", children: [] },
];

type DevLoginEnv = Partial<Record<"DEV_LOGIN" | "NODE_ENV", string>>;

/** Dev login works only with DEV_LOGIN=true, and never in production whatever the env says. */
export function devLoginEnabled(env: DevLoginEnv = process.env): boolean {
  return env.DEV_LOGIN === "true" && env.NODE_ENV !== "production";
}

/**
 * Creates the test Accounts that do not exist yet (verified, with no password), enrolls them in
 * billing and gives each its Child Profiles. With a Storage, the Public Parent also gets its Public
 * Stories (illustrations are stored there). Running it again changes nothing.
 */
export async function seedTestAccounts(db: Database, storage?: Storage): Promise<void> {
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

  const billing = createBilling({ db, clock: systemClock });
  const children = createChildren({ db, clock: systemClock, billing });
  const rows = await db
    .select({ id: authUser.id, email: authUser.email })
    .from(authUser)
    .where(
      inArray(
        authUser.email,
        TEST_ACCOUNTS.map((account) => account.email),
      ),
    );
  for (const { id, email } of rows) {
    const seed = TEST_ACCOUNTS.find((account) => account.email === email);
    if (!seed) continue;
    await billing.enroll(id);
    if (seed.role === "ProParent" || seed.role === "PublicParent") {
      await seedProSubscription(db, id);
    }
    if (seed.role === "Admin") {
      await db
        .update(authUser)
        .set({ admin: true, twoFactorEnabled: true })
        .where(eq(authUser.id, id));
    }
    if ((await children.list(id)).length === 0) {
      for (const child of seed.children) await children.create(id, child);
    }
    if (seed.role === "PublicParent" && storage) await seedPublicStories(db, storage, id);
  }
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
  return TEST_ACCOUNTS.filter((account) => seeded.has(account.email)).map(
    ({ email, name, role }) => ({ email, name, role }),
  );
}

/**
 * Better Auth plugin: `POST /dev-login/sign-in { email }` signs in as a test Account. The test
 * Admin's session counts as passed through 2FA, like its missing password.
 */
export function devLogin(db: Database) {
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
          await db
            .update(authSession)
            .set({ twoFactorVerified: true })
            .where(and(eq(authSession.id, session.id), eq(authSession.userId, found.user.id)));
          await setSessionCookie(ctx, { session, user: found.user });
          return ctx.json({ email: found.user.email });
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
