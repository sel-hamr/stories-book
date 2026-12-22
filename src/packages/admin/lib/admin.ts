// The admin panel's operations. Each one is done on behalf of an Admin and written to the audit
// log (before/after); the sensitive ones (ban, Credits gift, Override, deletion) need a reason.
import {
  type Balance,
  createBilling,
  createPlans,
  createSubscriptions,
  type MigrateResult,
  type OverrideFeatures,
  type PlanDraft,
} from "../../billing/index";
import { createCatalogue } from "../../catalogue/index";
import { type AdminIdentity, createAccounts } from "../../identity/accounts";
import { createStoryRecords } from "../../stories/records";
import { createAuditLog } from "./audit";
import { createCatalogueAdmin } from "./catalogue-admin";
import { dashboardNumbers } from "./dashboard";
import { sendPriceNotice } from "./price-emails";
import type { Admin, AdminDependencies, Done } from "./types";

const done: Done = { kind: "done" };
const reasonRequired = { kind: "reason-required" } as const;
const hasReason = (reason: string | undefined) => (reason ?? "").trim().length > 0;
const accountTarget = (id: string) => `account:${id}`;

export function createAdmin(deps: AdminDependencies): Admin {
  const { db, clock, storage } = deps;
  const billing = createBilling({ db, clock });
  const plans = createPlans({ db, clock });
  const subscriptions = createSubscriptions({ db, clock });
  const catalogue = createCatalogue({ db });
  const records = createStoryRecords({ db, billing, storage });
  const content = { purge: (accountId: string) => records.purgeFiles(accountId) };
  const accounts = createAccounts({ db, content });
  const audit = createAuditLog({ db, clock });

  const balanceOrNull = async (accountId: string): Promise<Balance | null> =>
    (await accounts.get(accountId)) ? billing.balance(accountId) : null;

  return {
    content,
    auditLog: (options) => audit.list(options),
    dashboard: (period) => dashboardNumbers({ db, clock }, period),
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
      const before = await balanceOrNull(accountId);
      if (!before) return { kind: "not-found" };
      await billing.grantPackCredits(accountId, credits, `admin-gift:${actor.id}`);
      const after = await billing.balance(accountId);
      await audit.record(actor, {
        action: "credits.gift",
        target: accountTarget(accountId),
        before,
        after,
        reason,
      });
      return done;
    },

    async setOverride(actor, accountId, features: OverrideFeatures, reason) {
      if (!hasReason(reason)) return reasonRequired;
      if (!(await accounts.get(accountId))) return { kind: "not-found" };
      const before = await billing.override(accountId);
      await billing.setOverride(accountId, features, reason);
      const after = await billing.override(accountId);
      await audit.record(actor, {
        action: "override.set",
        target: accountTarget(accountId),
        before,
        after,
        reason,
      });
      return done;
    },

    async setBanned(actor, accountId, banned, reason) {
      // Banning needs a reason; lifting a ban doesn't.
      if (banned && !hasReason(reason)) return reasonRequired;
      const account = await accounts.get(accountId);
      if (!account) return { kind: "not-found" };
      if (actor.id === accountId) return { kind: "self" };
      await accounts.setBanned(accountId, banned);
      await subscriptions.setSuspended(accountId, banned);
      await audit.record(actor, {
        action: banned ? "account.ban" : "account.unban",
        target: accountTarget(accountId),
        before: { banned: account.banned },
        after: { banned },
        reason,
      });
      return done;
    },

    async setAdmin(actor, accountId, admin) {
      const account = await accounts.get(accountId);
      const result = await accounts.setAdmin(actor.id, accountId, admin);
      if (result.kind !== "done" || !account) return result;
      await audit.record(actor, {
        action: admin ? "admin.grant" : "admin.revoke",
        target: accountTarget(accountId),
        before: { admin: account.admin },
        after: { admin },
      });
      return done;
    },

    async deleteAccount(actor, accountId, reason) {
      if (!hasReason(reason)) return reasonRequired;
      if (actor.id === accountId) return { kind: "self" };
      const account = await accounts.get(accountId);
      if (!account) return { kind: "not-found" };
      await accounts.remove(accountId);
      await audit.record(actor, {
        action: "account.delete",
        target: accountTarget(accountId),
        before: { email: account.email, name: account.name },
        after: null,
        reason,
      });
      return done;
    },

    plans: () => plans.list(),

    async saveDraft(actor, planId, changes: PlanDraft) {
      const result = await plans.saveDraft(planId, changes);
      if (result.kind === "saved") {
        await audit.record(actor, {
          action: "plan.draft",
          target: `plan:${planId}`,
          after: result.version,
        });
      }
      return result;
    },

    async publishPlan(actor, planId) {
      const result = await plans.publish(planId);
      if (result.kind === "published") {
        await audit.record(actor, {
          action: "plan.publish",
          target: `plan:${planId}`,
          after: result.version,
        });
      }
      return result;
    },

    previewMigration: (accountIds, planVersionId) => plans.preview(accountIds, planVersionId),

    async migrate(actor, accountIds, planVersionId): Promise<MigrateResult> {
      const result = await plans.migrate(accountIds, planVersionId);
      if (result.kind !== "migrated") return result;
      const planName = (await plans.list()).find((plan) =>
        plan.versions.some((version) => version.id === planVersionId),
      )?.name;
      for (const scheduled of result.scheduled) {
        await sendPriceNotice(deps, scheduled, planName ?? "");
      }
      await audit.record(actor, {
        action: "plan.migrate",
        target: `plan-version:${planVersionId}`,
        after: { planVersionId, immediate: result.immediate, scheduled: result.scheduled },
      });
      return result;
    },

    async runDue() {
      return { migrationsApplied: await plans.applyDueMigrations() };
    },

    creditCosts: () => plans.creditCosts(),

    async setCreditCost(actor, action, credits) {
      const before = (await plans.creditCosts()).find((cost) => cost.action === action);
      if (!before || !(await plans.setCreditCost(action, credits))) return { kind: "invalid" };
      await audit.record(actor, {
        action: "credit-cost.set",
        target: `credit-cost:${action}`,
        before: { credits: before.credits },
        after: { credits },
      });
      return done;
    },

    creditPacks: () => plans.creditPacks(),

    async saveCreditPack(actor, pack) {
      const before = (await plans.creditPacks()).find((existing) => existing.id === pack.id);
      if (!(await plans.saveCreditPack(pack))) return { kind: "invalid" };
      await audit.record(actor, {
        action: "credit-pack.save",
        target: `credit-pack:${pack.id}`,
        before: before ?? null,
        after: pack,
      });
      return done;
    },

    ...createCatalogueAdmin(catalogue, audit),

    failedGenerations: () => records.failed(),

    async refundGeneration(actor: AdminIdentity, storyId) {
      const result = await records.refund(storyId);
      if (result !== "refunded") return { kind: result };
      await audit.record(actor, {
        action: "generation.refund",
        target: `story:${storyId}`,
        after: { refunded: true },
      });
      return done;
    },
  };
}
