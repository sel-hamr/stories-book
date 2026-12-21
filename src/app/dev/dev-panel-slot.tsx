import { getDatabase } from "../../packages/db/index";
import { DevPanel } from "../../packages/dev-tools/index";
import { devLoginEnabled, listTestAccounts } from "../../packages/identity/dev-login";
import { currentAccount } from "../../packages/identity/server";
import { reportIssue } from "./issues/actions";

/** The dev panel, on every page while dev login is on; nothing otherwise. */
export async function DevPanelSlot() {
  if (!devLoginEnabled()) return null;
  const [accounts, account] = await Promise.all([
    listTestAccounts(getDatabase()),
    currentAccount(),
  ]);
  return (
    <DevPanel
      accounts={accounts}
      current={account ? { name: account.name, email: account.email } : undefined}
      report={reportIssue}
    />
  );
}
