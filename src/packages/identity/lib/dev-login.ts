import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { inArray } from "drizzle-orm";
import * as z from "zod";
import { createBilling, createSubscriptions } from "../../billing/index";
import { type ChildProfileInput, createChildren } from "../../children/index";
import { systemClock } from "../../clock/index";
import type { Database } from "../../db/index";
import { authUser, paymentCheckout } from "../../db/schema";

/** What a test Account stands for in the Test accounts box. Later tickets add Admin… */
export type TestAccountRole = "FreeParent" | "ProParent";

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
];

type DevLoginEnv = Partial<Record<"DEV_LOGIN" | "NODE_ENV", string>>;

/** Dev login works only with DEV_LOGIN=true, and never in production whatever the env says. */
export function devLoginEnabled(env: DevLoginEnv = process.env): boolean {
  return env.DEV_LOGIN === "true" && env.NODE_ENV !== "production";
}

/**
 * Creates the test Accounts that do not exist yet (verified, with no password), enrolls them in
 * billing and gives each its Child Profiles. Running it again changes nothing.
 */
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
    if (seed.role === "ProParent") await seedProSubscription(db, id);
    if ((await children.list(id)).length > 0) continue;
    for (const child of seed.children) await children.create(id, child);
  }
}

/**
 * A monthly Pro Subscription paid by card, as if a real checkout had gone through: Pro now with
 * its Plan Credits. Kept when it already exists, so seeding again changes nothing.
 */
async function seedProSubscription(db: Database, accountId: string): Promise<void> {
  const subscriptions = createSubscriptions({ db, clock: systemClock });
  if (await subscriptions.of(accountId)) return;
  const pro = await createBilling({ db, clock: systemClock }).publishedVersion("pro");
  const reference = `seed_${accountId}`;
  await db
    .insert(paymentCheckout)
    .values({
      reference,
      accountId,
      item: `subscription:${pro.id}:monthly`,
      amountMinor: pro.priceMonthlyMinor,
      returnUrl: "/account",
      method: "card",
      status: "paid",
      createdAt: new Date(),
    })
    .onConflictDoNothing();
  await subscriptions.activate({
    accountId,
    planVersionId: pro.id,
    period: "monthly",
    reference,
    amountMinor: pro.priceMonthlyMinor,
    locale: "fr",
  });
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
