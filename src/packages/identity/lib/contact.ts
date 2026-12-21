import { eq } from "drizzle-orm";
import type { Database } from "../../db/index";
import { authUser } from "../../db/schema";

export interface Contact {
  name: string;
  email: string;
}

/** The Account's name and email, or null when the Account no longer exists. */
export async function contactOf(db: Database, accountId: string): Promise<Contact | null> {
  const [row] = await db
    .select({ name: authUser.name, email: authUser.email })
    .from(authUser)
    .where(eq(authUser.id, accountId));
  return row ?? null;
}
