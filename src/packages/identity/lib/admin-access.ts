import { and, eq } from "drizzle-orm";
import type { Database } from "../../db/index";
import { authAccount, authSession, authUser } from "../../db/schema";
import type { Identity } from "./identity";

export interface AdminIdentity {
  id: string;
  name: string;
  email: string;
}

/**
 * Whether this request may use the admin panel: an Admin whose TOTP is set up and whose session
 * passed it. Otherwise, what stands in the way.
 */
export type AdminAccess =
  | { kind: "admin"; admin: AdminIdentity }
  | { kind: "signed-out" }
  | { kind: "not-admin" }
  /** An Admin without TOTP yet: set it up first (confirming with their password if they have one). */
  | { kind: "setup-2fa"; hasPassword: boolean }
  /** An Admin whose session didn't pass TOTP (opened before 2FA was set up). */
  | { kind: "verify-2fa" };

export async function adminAccess(
  db: Database,
  identity: Identity,
  headers: Headers,
): Promise<AdminAccess> {
  const session = await identity.api.getSession({ headers });
  if (!session) return { kind: "signed-out" };
  const [row] = await db
    .select({
      id: authUser.id,
      name: authUser.name,
      email: authUser.email,
      admin: authUser.admin,
      twoFactorEnabled: authUser.twoFactorEnabled,
      verified: authSession.twoFactorVerified,
    })
    .from(authSession)
    .innerJoin(authUser, eq(authUser.id, authSession.userId))
    .where(eq(authSession.id, session.session.id));
  if (!row) return { kind: "signed-out" };
  if (!row.admin) return { kind: "not-admin" };
  if (!row.twoFactorEnabled) {
    const [password] = await db
      .select({ id: authAccount.id })
      .from(authAccount)
      .where(and(eq(authAccount.userId, row.id), eq(authAccount.providerId, "credential")))
      .limit(1);
    return { kind: "setup-2fa", hasPassword: password !== undefined };
  }
  if (!row.verified) return { kind: "verify-2fa" };
  return { kind: "admin", admin: { id: row.id, name: row.name, email: row.email } };
}
