// The admin panel's operations. Each one is done on behalf of an Admin and written to the audit
// log (before/after) in the same transaction; the sensitive ones (ban, Credits gift, Override,
// deletion) need a reason.
import type { MigrateResult, OverrideFeatures, PlanDraft } from "../../billing/index";
import { createModeration } from "../../library/moderation";
import { createCommerce } from "../../payments/index";
import { createAuditLog } from "./audit";
import { createCatalogueAdmin } from "./catalogue-admin";
import { dashboardNumbers } from "./dashboard";
import { createModerationAdmin } from "./moderation-admin";
import { sendPriceNotice } from "./price-emails";
import { createPrintingAdmin } from "./printing-admin";
import { servicesOn, transactional } from "./services";
import { type Admin, type AdminDependencies, accountTarget, type Done } from "./types";

const done: Done = { kind: "done" };
const reasonRequired = { kind: "reason-required" } as const;
const hasReason = (reason: string | undefined) => (reason ?? "").trim().length > 0;

export function createAdmin(deps: AdminDependencies): Admin {
  const { db, clock, storage, payments } = deps;
  const { billing, plans, subscriptions, records, accounts, audit } = servicesOn(
    db,
    clock,
    storage,
  );
  const inTransaction = transactional(db, clock, storage);
  const commerce = createCommerce({ ...deps, payments });

  return {
    auditLog: (options) => audit.list(options),
    async dashboard(period) {
      const numbers = await dashboardNumbers({ db, clock }, period);
      const [commerceNumbers, moderation, printedBooks] = await Promise.all([
        commerce.dashboard(numbers.since),
        createModeration({ db, clock }).queueSizes(),
        commerce.printing.countsByStatus(),
      ]);
      return { ...numbers, commerce: commerceNumbers, moderation, printedBooks };
    },
    lookup: (text) => accounts.lookup(text),
    accountIdsByEmail: (emails) => accounts.idsByEmail(emails),

    async account(accountId) {
      const account = await accounts.get(accountId);
      if (!account) return null;
      const [entitlements, balance, override, pending, subscription, stories] = await Promise.all([
        billing.entitlements(accountId),
        billing.balance(accountId),
        billing.override(accountId),
        plans.pendingOf(accountId),
        subscriptions.of(accountId),
        records.ofAccount(accountId),
      ]);
      return { account, entitlements, balance, override, pending, subscription, stories };
    },

    async giftCredits(actor, accountId, credits, reason) {
      if (!hasReason(reason)) return reasonRequired;
      if (!Number.isInteger(credits) || credits <= 0) return { kind: "invalid" };
      if (!(await accounts.get(accountId))) return { kind: "not-found" };
      return inTransaction(async (tx) => {
        const before = await tx.billing.balance(accountId);
        await tx.billing.grantPackCredits(accountId, credits, `admin-gift:${actor.id}`);
        const after = await tx.billing.balance(accountId);
        const target = accountTarget(accountId);
        await tx.audit.record(actor, { action: "credits.gift", target, before, after, reason });
        return done;
      });
    },

    async setOverride(actor, accountId, features: OverrideFeatures, reason) {
      if (!hasReason(reason)) return reasonRequired;
      if (!(await accounts.get(accountId))) return { kind: "not-found" };
      return inTransaction(async (tx) => {
        const before = await tx.billing.override(accountId);
        await tx.billing.setOverride(accountId, features, reason);
        const after = await tx.billing.override(accountId);
        const target = accountTarget(accountId);
        await tx.audit.record(actor, { action: "override.set", target, before, after, reason });
        return done;
      });
    },

    async setBanned(actor, accountId, banned, reason) {
      // Banning needs a reason; lifting a ban doesn't.
      if (banned && !hasReason(reason)) return reasonRequired;
      if (actor.id === accountId) return { kind: "self" };
      const account = await accounts.get(accountId);
      if (!account) return { kind: "not-found" };
      return inTransaction(async (tx) => {
        await tx.accounts.setBanned(accountId, banned);
        await tx.subscriptions.setSuspended(accountId, banned);
        await tx.audit.record(actor, {
          action: banned ? "account.ban" : "account.unban",
          target: accountTarget(accountId),
          before: { banned: account.banned },
          after: { banned },
          reason,
        });
        return done;
      });
    },

    setAdmin: (actor, accountId, admin) =>
      inTransaction(async (tx) => {
        const account = await tx.accounts.get(accountId);
        const result = await tx.accounts.setAdmin(actor.id, accountId, admin);
        if (result.kind !== "done" || !account) return result;
        await tx.audit.record(actor, {
          action: admin ? "admin.grant" : "admin.revoke",
          target: accountTarget(accountId),
          before: { admin: account.admin },
          after: { admin },
        });
        return done;
      }),

    async deleteAccount(actor, accountId, reason) {
      if (!hasReason(reason)) return reasonRequired;
      if (actor.id === accountId) return { kind: "self" };
      if (!(await accounts.get(accountId))) return { kind: "not-found" };
      // Files can't be rolled back: they go first, then the rows and the audit entry together.
      await records.purgeFiles(accountId);
      await commerce.transfers.purgeAccount(accountId);
      return inTransaction(async (tx) => {
        await tx.accounts.remove(accountId);
        // The audit log is kept forever: it names the Account by id only, not its email.
        await tx.audit.record(actor, {
          action: "account.delete",
          target: accountTarget(accountId),
          before: { exists: true },
          after: null,
          reason,
        });
        return done;
      });
    },

    plans: () => plans.list(),

    saveDraft: (actor, planId, changes: PlanDraft) =>
      inTransaction(async (tx) => {
        const result = await tx.plans.saveDraft(planId, changes);
        if (result.kind === "saved") {
          await tx.audit.record(actor, {
            action: "plan.draft",
            target: `plan:${planId}`,
            before: result.before,
            after: result.version,
          });
        }
        return result;
      }),

    publishPlan: (actor, planId) =>
      inTransaction(async (tx) => {
        const result = await tx.plans.publish(planId);
        if (result.kind === "published") {
          await tx.audit.record(actor, {
            action: "plan.publish",
            target: `plan:${planId}`,
            before: { status: "draft", version: result.version.version },
            after: result.version,
          });
        }
        return result;
      }),

    previewMigration: (accountIds, planVersionId) => plans.preview(accountIds, planVersionId),

    async migrate(actor, accountIds, planVersionId): Promise<MigrateResult> {
      const result = await inTransaction(async (tx) => {
        const migrated = await tx.plans.migrate(accountIds, planVersionId);
        if (migrated.kind !== "migrated") return migrated;
        await tx.audit.record(actor, {
          action: "plan.migrate",
          target: `plan-version:${planVersionId}`,
          after: { planVersionId, immediate: migrated.immediate, scheduled: migrated.scheduled },
        });
        return migrated;
      });
      // Emails go once the migration is kept.
      if (result.kind === "migrated") {
        for (const scheduled of result.scheduled) await sendPriceNotice(deps, scheduled);
      }
      return result;
    },

    async runDue() {
      return { migrationsApplied: await plans.applyDueMigrations() };
    },

    creditCosts: () => plans.creditCosts(),

    setCreditCost: (actor, action, credits) =>
      inTransaction(async (tx) => {
        const before = (await tx.plans.creditCosts()).find((cost) => cost.action === action);
        if (!before || !(await tx.plans.setCreditCost(action, credits))) {
          return { kind: "invalid" as const };
        }
        await tx.audit.record(actor, {
          action: "credit-cost.set",
          target: `credit-cost:${action}`,
          before: { credits: before.credits },
          after: { credits },
        });
        return done;
      }),

    creditPacks: () => plans.creditPacks(),

    saveCreditPack: (actor, pack) =>
      inTransaction(async (tx) => {
        const before = (await tx.plans.creditPacks()).find((existing) => existing.id === pack.id);
        if (!(await tx.plans.saveCreditPack(pack))) return { kind: "invalid" as const };
        await tx.audit.record(actor, {
          action: "credit-pack.save",
          target: `credit-pack:${pack.id}`,
          before: before ?? null,
          after: pack,
        });
        return done;
      }),

    ...createCatalogueAdmin(inTransaction),
    ...createModerationAdmin(deps),
    ...createPrintingAdmin(commerce.printing, clock),

    pendingPayments: () => commerce.transfers.pending(),
    transferReceipt: (reference) => commerce.transfers.receipt(reference),

    validateTransfer: (actor, reference) =>
      commerce.transfers.validate(reference, (tx) =>
        createAuditLog({ db: tx, clock }).record(actor, {
          action: "transfer.validate",
          target: `transfer:${reference}`,
          before: { status: "in-review" },
          after: { status: "validated" },
        }),
      ),

    rejectTransfer: (actor, reference, reason) =>
      commerce.transfers.reject(reference, reason, (tx) =>
        createAuditLog({ db: tx, clock }).record(actor, {
          action: "transfer.reject",
          target: `transfer:${reference}`,
          before: { status: "in-review" },
          after: { status: "rejected" },
          reason,
        }),
      ),

    failedGenerations: () => records.failed(),

    refundGeneration: (actor, storyId) =>
      inTransaction(async (tx) => {
        const result = await tx.records.refund(storyId);
        if (result !== "refunded") return { kind: result };
        await tx.audit.record(actor, {
          action: "generation.refund",
          target: `story:${storyId}`,
          before: { refunded: false },
          after: { refunded: true },
        });
        return done;
      }),
  };
}
