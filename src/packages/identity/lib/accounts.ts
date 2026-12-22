// Accounts as an Admin sees them: lookup, the admin flag (never changed on oneself), ban and
// deletion. Sign-in itself is Better Auth's (identity.ts), which refuses banned Accounts.
import { asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { Database } from "../../db/index";
import { authSession, authUser } from "../../db/schema";

export interface AccountRecord {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  admin: boolean;
  banned: boolean;
  twoFactorEnabled: boolean;
}

export type SetAdminResult = { kind: "done" } | { kind: "self" } | { kind: "not-found" };

/** Removes what an Account owns outside its rows (Stories' files), before the rows go. */
export interface AccountContent {
  purge(accountId: string): Promise<void>;
}

export interface Accounts {
  get(accountId: string): Promise<AccountRecord | null>;
  /** Accounts whose email or name contains the text, newest first (at most 50). */
  lookup(text: string): Promise<AccountRecord[]>;
  /** Makes the Account with this email the first Admin. False once any Admin exists. */
  grantFirstAdmin(email: string): Promise<boolean>;
  /** An Admin grants or revokes admin on another Account, never on themselves. */
  setAdmin(actorId: string, accountId: string, admin: boolean): Promise<SetAdminResult>;
  /** Bans (signs out, blocks sign-in) or unbans. False when the Account doesn't exist. */
  setBanned(accountId: string, banned: boolean): Promise<boolean>;
  /**
   * Deletes the Account and everything it owns: Child Profiles, Stories and their files,
   * Credits, sessions. Consents, payments and the audit log are kept. False when it doesn't exist.
   */
  remove(accountId: string): Promise<boolean>;
  /** A Parent deletes their own Account. Refused for an Admin: another Admin revokes admin first. */
  removeOwn(
    accountId: string,
  ): Promise<{ kind: "done" } | { kind: "admin" } | { kind: "not-found" }>;
  /** Ids of the Accounts with these emails (case-insensitive); unknown emails are skipped. */
  idsByEmail(emails: string[]): Promise<string[]>;
}

const RECORD = {
  id: authUser.id,
  name: authUser.name,
  email: authUser.email,
  createdAt: authUser.createdAt,
  admin: authUser.admin,
  banned: authUser.banned,
  twoFactorEnabled: authUser.twoFactorEnabled,
};

/** `%` and `_` typed by an Admin match themselves. */
const literal = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

export function createAccounts({
  db,
  content,
}: {
  db: Database;
  content?: AccountContent;
}): Accounts {
  return {
    async get(accountId) {
      const [row] = await db.select(RECORD).from(authUser).where(eq(authUser.id, accountId));
      return row ?? null;
    },

    async lookup(text) {
      const pattern = `%${literal(text.trim())}%`;
      return db
        .select(RECORD)
        .from(authUser)
        .where(or(ilike(authUser.email, pattern), ilike(authUser.name, pattern)))
        .orderBy(sql`${authUser.createdAt} desc`, asc(authUser.email))
        .limit(50);
    },

    async grantFirstAdmin(email) {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ id: authUser.id })
          .from(authUser)
          .where(eq(authUser.admin, true))
          .limit(1)
          .for("update");
        if (existing) return false;
        const granted = await tx
          .update(authUser)
          .set({ admin: true })
          .where(eq(authUser.email, email))
          .returning({ id: authUser.id });
        return granted.length > 0;
      });
    },

    async setAdmin(actorId, accountId, admin) {
      if (actorId === accountId) return { kind: "self" };
      const updated = await db
        .update(authUser)
        .set({ admin })
        .where(eq(authUser.id, accountId))
        .returning({ id: authUser.id });
      return updated.length > 0 ? { kind: "done" } : { kind: "not-found" };
    },

    async setBanned(accountId, banned) {
      const updated = await db
        .update(authUser)
        .set({ banned })
        .where(eq(authUser.id, accountId))
        .returning({ id: authUser.id });
      if (updated.length === 0) return false;
      if (banned) await db.delete(authSession).where(eq(authSession.userId, accountId));
      return true;
    },

    async remove(accountId) {
      const [row] = await db
        .select({ id: authUser.id })
        .from(authUser)
        .where(eq(authUser.id, accountId));
      if (!row) return false;
      await content?.purge(accountId);
      // Rows owned by the Account cascade from it.
      await db.delete(authUser).where(eq(authUser.id, accountId));
      return true;
    },

    async removeOwn(accountId) {
      const account = await this.get(accountId);
      if (!account) return { kind: "not-found" };
      if (account.admin) return { kind: "admin" };
      await this.remove(accountId);
      return { kind: "done" };
    },

    async idsByEmail(emails) {
      const wanted = [...new Set(emails.map((email) => email.trim().toLowerCase()))].filter(
        Boolean,
      );
      if (wanted.length === 0) return [];
      const rows = await db
        .select({ id: authUser.id })
        .from(authUser)
        .where(inArray(sql`lower(${authUser.email})`, wanted));
      return rows.map((row) => row.id);
    },
  };
}
