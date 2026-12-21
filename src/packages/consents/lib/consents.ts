import { asc, eq } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { consent } from "../../db/schema";

export type ConsentType = "personalisation" | "transfer-abroad" | "publishing";

export interface ConsentInput {
  type: ConsentType;
  /** What the Parent was shown when consenting (provider, country, children…). */
  details: Record<string, unknown>;
}

export interface Consent extends ConsentInput {
  id: string;
  createdAt: Date;
}

export interface Consents {
  /** Records consents given now. They are kept forever, even after the Account is deleted. */
  record(accountId: string, consents: readonly ConsentInput[]): Promise<void>;
  /** The Account's consents, oldest first. */
  list(accountId: string): Promise<Consent[]>;
}

export function createConsents({ db, clock }: { db: Database; clock: Clock }): Consents {
  return {
    async record(accountId, consents) {
      if (consents.length === 0) return;
      const createdAt = clock.now();
      await db.insert(consent).values(
        consents.map((input) => ({
          id: crypto.randomUUID(),
          accountId,
          type: input.type,
          details: input.details,
          createdAt,
        })),
      );
    },
    async list(accountId) {
      const rows = await db
        .select()
        .from(consent)
        .where(eq(consent.accountId, accountId))
        .orderBy(asc(consent.createdAt), asc(consent.id));
      return rows.map((row) => ({
        id: row.id,
        type: row.type,
        details: row.details as Record<string, unknown>,
        createdAt: row.createdAt,
      }));
    },
  };
}
