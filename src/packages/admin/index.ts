// Admin entry point: the admin panel's operations (Accounts, Plans, catalogues, failed
// Generations, dashboard), each logged in the audit log with a reason where it matters.

export { createAdmin } from "./lib/admin";
export { type AuditEntry } from "./lib/audit";
export {
  DASHBOARD_PERIODS,
  type DashboardNumbers,
  type DashboardPeriod,
  type Metric,
} from "./lib/dashboard";
export type { ModerateResult } from "./lib/moderation-admin";
export { publicStoryTarget } from "./lib/moderation-admin";
export type { PrintingAdmin } from "./lib/printing-admin";
export { printedBookTarget } from "./lib/printing-admin";
export type { AccountView, Admin, AdminDashboard, AdminDependencies } from "./lib/types";
export { accountTarget } from "./lib/types";
