import type { Database } from "../../db/index";
import { authUser } from "../../db/schema";

/** Inserts a bare Account (as Better Auth would on sign-up) and returns its id. */
export async function insertAccount(db: Database, email: string): Promise<string> {
  const id = crypto.randomUUID();
  await db.insert(authUser).values({ id, name: email.split("@")[0] ?? email, email });
  return id;
}
