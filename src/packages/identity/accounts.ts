// Accounts entry point: what an Admin does to Accounts (lookup, admin flag, ban, deletion) and the
// access check of the admin panel (Admin, TOTP set up, session verified with it).
export type {
  AccountContent,
  AccountRecord,
  Accounts,
  SetAdminResult,
} from "./lib/accounts";
export { createAccounts } from "./lib/accounts";
export type { AdminAccess, AdminIdentity } from "./lib/admin-access";
export { adminAccess } from "./lib/admin-access";
