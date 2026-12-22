import { desc, eq } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { auditEntry } from "../../db/schema";
import type { AdminIdentity } from "../../identity/accounts";

/** One admin action as logged: who, when, what, on what, before/after and the reason given. */
export interface AuditEntry {
  id: number;
  actorId: string;
  actorEmail: string;
  action: string;
  target: string;
  before: unknown;
  after: unknown;
  reason: string | null;
  createdAt: Date;
}

export interface AuditInput {
  action: string;
  target: string;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
}

export interface AuditLog {
  record(actor: AdminIdentity, input: AuditInput): Promise<void>;
  /** Newest first; only the entries about one target when given. */
  list(options?: { target?: string; limit?: number }): Promise<AuditEntry[]>;
}

/** The log is only ever added to: nothing here updates or deletes an entry. */
export function createAuditLog({ db, clock }: { db: Database; clock: Clock }): AuditLog {
  return {
    async record(actor, input) {
      await db.insert(auditEntry).values({
        actorId: actor.id,
        actorEmail: actor.email,
        action: input.action,
        target: input.target,
        before: input.before ?? null,
        after: input.after ?? null,
        reason: input.reason?.trim() || null,
        createdAt: clock.now(),
      });
    },

    async list({ target, limit = 200 } = {}) {
      const query = db.select().from(auditEntry);
      const filtered = target ? query.where(eq(auditEntry.target, target)) : query;
      return filtered.orderBy(desc(auditEntry.createdAt), desc(auditEntry.id)).limit(limit);
    },
  };
}
