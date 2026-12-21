import { and, asc, count, eq, sql } from "drizzle-orm";
import type { Billing } from "../../billing/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { childProfile } from "../../db/schema";

export interface ChildProfileInput {
  firstName: string;
  /** ISO date, `YYYY-MM-DD`. */
  birthDate: string;
  /** Free text: what the child loves, fears, plays with… */
  preferences: string;
}

export interface ChildProfile extends ChildProfileInput {
  id: string;
  /** Above the Plan's cap (e.g. after a downgrade): kept and viewable, not editable, can't star. */
  readOnly: boolean;
  createdAt: Date;
  updatedAt: Date;
}

type Invalid = { kind: "invalid"; field: keyof ChildProfileInput };

export type CreateResult =
  { kind: "created"; profile: ChildProfile } | { kind: "cap-reached"; cap: number } | Invalid;

export type UpdateResult =
  { kind: "updated" } | { kind: "not-found" } | { kind: "read-only" } | Invalid;

export type RemoveResult = { kind: "removed" } | { kind: "not-found" };

export interface ChildrenDependencies {
  db: Database;
  clock: Clock;
  billing: Billing;
}

export interface Children {
  /** The Account's Child Profiles, oldest first. The first `cap` are editable, the rest read-only. */
  list(accountId: string): Promise<ChildProfile[]>;
  create(accountId: string, input: ChildProfileInput): Promise<CreateResult>;
  update(accountId: string, id: string, input: ChildProfileInput): Promise<UpdateResult>;
  /** Deleting is allowed even for a read-only profile. */
  remove(accountId: string, id: string): Promise<RemoveResult>;
  /** Whether these profiles may star in a new Story: at least one, all the Account's, none read-only. */
  canStar(accountId: string, ids: readonly string[]): Promise<boolean>;
}

const FIRST_NAME_MAX = 60;
const PREFERENCES_MAX = 500;

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function clean(input: ChildProfileInput, today: string): ChildProfileInput | Invalid {
  const firstName = input.firstName.trim().replace(/\s+/g, " ");
  if (!firstName || firstName.length > FIRST_NAME_MAX)
    return { kind: "invalid", field: "firstName" };
  const birthDate = input.birthDate.trim();
  const parsed = new Date(`${birthDate}T00:00:00Z`);
  const isRealDay =
    /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
    !Number.isNaN(parsed.getTime()) &&
    isoDay(parsed) === birthDate;
  if (!isRealDay || birthDate > today) return { kind: "invalid", field: "birthDate" };
  const preferences = input.preferences.trim();
  if (preferences.length > PREFERENCES_MAX) return { kind: "invalid", field: "preferences" };
  return { firstName, birthDate, preferences };
}

export function createChildren({ db, clock, billing }: ChildrenDependencies): Children {
  async function list(accountId: string): Promise<ChildProfile[]> {
    const { childProfileCap } = await billing.entitlements(accountId);
    const rows = await db
      .select({
        id: childProfile.id,
        firstName: childProfile.firstName,
        birthDate: childProfile.birthDate,
        preferences: childProfile.preferences,
        createdAt: childProfile.createdAt,
        updatedAt: childProfile.updatedAt,
      })
      .from(childProfile)
      .where(eq(childProfile.accountId, accountId))
      .orderBy(asc(childProfile.createdAt), asc(childProfile.id));
    return rows.map((row, index) => ({ ...row, readOnly: index >= childProfileCap }));
  }

  return {
    list,

    async create(accountId, input) {
      const now = clock.now();
      const cleaned = clean(input, isoDay(now));
      if ("kind" in cleaned) return cleaned;
      const { childProfileCap: cap } = await billing.entitlements(accountId);
      return db.transaction(async (tx): Promise<CreateResult> => {
        // One create at a time per Account, so two tabs can't both slip under the cap.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`children:${accountId}`}))`);
        const [existing] = await tx
          .select({ total: count() })
          .from(childProfile)
          .where(eq(childProfile.accountId, accountId));
        if ((existing?.total ?? 0) >= cap) return { kind: "cap-reached", cap };
        const profile = { id: crypto.randomUUID(), ...cleaned, createdAt: now, updatedAt: now };
        await tx.insert(childProfile).values({ ...profile, accountId });
        return { kind: "created", profile: { ...profile, readOnly: false } };
      });
    },

    async update(accountId, id, input) {
      const profile = (await list(accountId)).find((child) => child.id === id);
      if (!profile) return { kind: "not-found" };
      if (profile.readOnly) return { kind: "read-only" };
      const now = clock.now();
      const cleaned = clean(input, isoDay(now));
      if ("kind" in cleaned) return cleaned;
      await db
        .update(childProfile)
        .set({ ...cleaned, updatedAt: now })
        .where(and(eq(childProfile.id, id), eq(childProfile.accountId, accountId)));
      return { kind: "updated" };
    },

    async remove(accountId, id) {
      const removed = await db
        .delete(childProfile)
        .where(and(eq(childProfile.id, id), eq(childProfile.accountId, accountId)))
        .returning({ id: childProfile.id });
      return removed.length > 0 ? { kind: "removed" } : { kind: "not-found" };
    },

    async canStar(accountId, ids) {
      if (ids.length === 0) return false;
      const starrable = new Set(
        (await list(accountId)).filter((child) => !child.readOnly).map((child) => child.id),
      );
      return ids.every((id) => starrable.has(id));
    },
  };
}
