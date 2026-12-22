import type {
  Balance,
  CreditPackView,
  Entitlements,
  MigrateResult,
  MigrationPreview,
  OverrideFeatures,
  PlanDraft,
  PlanView,
  PublishResult,
  SaveDraftResult,
  Subscription,
} from "../../billing/index";
import type {
  CatalogueInput,
  CatalogueItem,
  CatalogueKind,
  SaveCatalogueResult,
} from "../../catalogue/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { Email } from "../../email/index";
import type { AccountRecord, AdminIdentity, SetAdminResult } from "../../identity/accounts";
import type {
  Dashboard as CommerceNumbers,
  DecideResult,
  Payments,
  Transfer,
} from "../../payments/index";
import type { PrintedBookStatus } from "../../printing/index";
import type { Storage } from "../../storage/index";
import type { FailedGeneration, RefundResult, StoryMetadata } from "../../stories/records";
import type { AuditEntry } from "./audit";
import type { DashboardNumbers, DashboardPeriod } from "./dashboard";
import type { ModerationAdmin } from "./moderation-admin";
import type { PrintingAdmin } from "./printing-admin";

export interface AdminDependencies {
  db: Database;
  clock: Clock;
  email: Email;
  storage: Storage;
  /** Only read here: the dashboard's Pro and revenue numbers and transfers come from payments. */
  payments: Payments;
  /** Public origin of the app, for links in emails. */
  appUrl: string;
}

/** The audit log's name for an Account, as `auditLog({ target })` filters it. */
export const accountTarget = (accountId: string) => `account:${accountId}`;

/** The base numbers, plus active Pro Accounts, the Pending payments queue and revenue by method. */
export interface AdminDashboard extends DashboardNumbers {
  commerce: CommerceNumbers;
  /** Public Stories waiting in the To review queue, and those reported or hidden by Reports. */
  moderation: { reviews: number; reports: number };
  /** Printed Book orders in each status now. */
  printedBooks: Record<PrintedBookStatus, number>;
}

export type Done = { kind: "done" };
export type ReasonRequired = { kind: "reason-required" };
export type NotFound = { kind: "not-found" };

/** Everything an Admin sees of one Account. Its private Stories are metadata only. */
export interface AccountView {
  account: AccountRecord;
  entitlements: Entitlements;
  balance: Balance;
  override: { features: OverrideFeatures; reason: string } | null;
  /** A dearer Plan Version waiting for its date. */
  pending: { planVersionId: number; effectiveAt: Date } | null;
  subscription: Subscription | null;
  stories: StoryMetadata[];
}

/** The To review and Reports area: see ModerationAdmin. Printed Book orders: see PrintingAdmin. */
export interface Admin extends ModerationAdmin, PrintingAdmin {
  auditLog(options?: { target?: string; limit?: number }): Promise<AuditEntry[]>;
  dashboard(period: DashboardPeriod): Promise<AdminDashboard>;

  lookup(text: string): Promise<AccountRecord[]>;
  /** The Accounts with these exact emails, for picking whom to migrate. */
  accountIdsByEmail(emails: string[]): Promise<string[]>;
  account(accountId: string): Promise<AccountView | null>;
  /** Pack Credits, with a reason. */
  giftCredits(
    actor: AdminIdentity,
    accountId: string,
    credits: number,
    reason: string,
  ): Promise<Done | ReasonRequired | NotFound | { kind: "invalid" }>;
  /** Replaces the Account's Override (empty removes it), with a reason. */
  setOverride(
    actor: AdminIdentity,
    accountId: string,
    features: OverrideFeatures,
    reason: string,
  ): Promise<Done | ReasonRequired | NotFound>;
  /**
   * Ban (with a reason): sign-in blocked, sessions ended, Subscription suspended; nothing deleted
   * or refunded. Unban reverses it.
   */
  setBanned(
    actor: AdminIdentity,
    accountId: string,
    banned: boolean,
    reason: string,
  ): Promise<Done | ReasonRequired | NotFound | { kind: "self" }>;
  setAdmin(actor: AdminIdentity, accountId: string, admin: boolean): Promise<SetAdminResult>;
  /** Deletes the Account and everything it owns, with a reason. */
  deleteAccount(
    actor: AdminIdentity,
    accountId: string,
    reason: string,
  ): Promise<Done | ReasonRequired | NotFound | { kind: "self" }>;

  plans(): Promise<PlanView[]>;
  saveDraft(actor: AdminIdentity, planId: string, changes: PlanDraft): Promise<SaveDraftResult>;
  publishPlan(actor: AdminIdentity, planId: string): Promise<PublishResult>;
  previewMigration(accountIds: string[], planVersionId: number): Promise<MigrationPreview>;
  /** Migrates; Parents whose price rises are emailed and moved 30 days later. */
  migrate(
    actor: AdminIdentity,
    accountIds: string[],
    planVersionId: number,
  ): Promise<MigrateResult>;
  /** The time-based work: scheduled Plan Version migrations whose date has come. */
  runDue(): Promise<{ migrationsApplied: number }>;
  creditCosts(): Promise<{ action: string; credits: number }[]>;
  setCreditCost(
    actor: AdminIdentity,
    action: string,
    credits: number,
  ): Promise<Done | { kind: "invalid" }>;
  creditPacks(): Promise<CreditPackView[]>;
  saveCreditPack(actor: AdminIdentity, pack: CreditPackView): Promise<Done | { kind: "invalid" }>;

  /** Every item of a catalogue, retired ones included. */
  catalogue(kind: CatalogueKind): Promise<CatalogueItem[]>;
  saveCatalogueItem(actor: AdminIdentity, input: CatalogueInput): Promise<SaveCatalogueResult>;
  setCatalogueItemActive(
    actor: AdminIdentity,
    kind: CatalogueKind,
    id: string,
    active: boolean,
  ): Promise<Done | NotFound>;

  /** Pending payments: bank transfers with a receipt awaiting a decision, oldest first. */
  pendingPayments(): Promise<Transfer[]>;
  /** A transfer's receipt file (Admins only), or null once deleted. */
  transferReceipt(reference: string): Promise<{ data: Uint8Array; contentType: string } | null>;
  /** The money arrived: the purchase is granted and the Parent emailed. Audited. */
  validateTransfer(actor: AdminIdentity, reference: string): Promise<DecideResult>;
  /** The money did not arrive (reason required): nothing granted, the Parent emailed why. Audited. */
  rejectTransfer(actor: AdminIdentity, reference: string, reason: string): Promise<DecideResult>;

  failedGenerations(): Promise<FailedGeneration[]>;
  /** Gives a failed Story's Credits back, unless they already were. */
  refundGeneration(
    actor: AdminIdentity,
    storyId: string,
  ): Promise<Done | { kind: Exclude<RefundResult, "refunded"> }>;
}
