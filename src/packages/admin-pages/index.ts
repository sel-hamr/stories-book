// Admin pages: the admin panel (dashboard, Accounts, Pending payments, Plans, catalogues, failed
// Generations, audit log) and its 2FA gate. Used by Admins only: its labels are in English.

export type { AccountActions } from "./lib/account-actions";
export { AdminAccountsPage } from "./lib/accounts-page";
export type { ActionState, AdminAction } from "./lib/action-form";
export { AdminAuditPage } from "./lib/audit-page";
export { AdminCataloguesPage, type CatalogueActions } from "./lib/catalogues-page";
export { AdminDashboardPage } from "./lib/dashboard-page";
export { AdminGatePage } from "./lib/gate-page";
export { AdminGenerationsPage } from "./lib/generations-page";
export { AdminPaymentsPage, type PaymentActions } from "./lib/payments-page";
export type { PlanActions } from "./lib/plan-forms";
export { AdminPlansPage } from "./lib/plans-page";
export { AdminPrintedBooksPage, type PrintedBookActions } from "./lib/printed-books-page";
export { AdminPublicStoriesPage, type PublicStoryActions } from "./lib/public-stories-page";
export { mad } from "./lib/styles";
