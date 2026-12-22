"use server";

import { redirect } from "next/navigation";
import type { DeleteAccountResult } from "../../packages/account-pages/index";
import { getDatabase } from "../../packages/db/index";
import { createAccounts } from "../../packages/identity/accounts";
import { currentAccount } from "../../packages/identity/server";
import { getStoryRecords } from "../../packages/stories/server";

/**
 * Deletes the signed-in Parent's Account and everything it owns, then lands on the home page.
 * Admins can't: another Admin revokes admin first, so one always remains.
 */
export async function deleteOwnAccount(confirmation: string): Promise<DeleteAccountResult> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  if (confirmation.trim() !== "DELETE") return { error: "confirm" };
  const records = getStoryRecords();
  const accounts = createAccounts({
    db: getDatabase(),
    content: { purge: (accountId) => records.purgeFiles(accountId) },
  });
  const result = await accounts.removeOwn(account.id);
  if (result.kind === "admin") return { error: "admin" };
  redirect("/");
}
