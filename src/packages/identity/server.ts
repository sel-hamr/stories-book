// Server entry point: the app's identity built from env, and the Account signed in on a request.
export type { SignedInAccount } from "./lib/app-identity";
export {
  currentAccount,
  currentAdminAccess,
  getIdentity,
  googleSignInEnabled,
} from "./lib/app-identity";
