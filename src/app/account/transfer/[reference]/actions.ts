"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ReceiptState } from "../../../../packages/account-pages/index";
import { currentAccount } from "../../../../packages/identity/server";
import { RECEIPT_MAX_BYTES } from "../../../../packages/payments/index";
import { getCommerce } from "../../../../packages/payments/server";

/** The signed-in Parent uploads the receipt of their own transfer. */
export async function submitReceipt(
  reference: string,
  _state: ReceiptState,
  formData: FormData,
): Promise<ReceiptState> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const file = formData.get("receipt");
  if (!(file instanceof File)) return { error: "invalid-file" };
  // Refused before reading a huge file into memory; the module checks the bytes it gets too.
  if (file.size > RECEIPT_MAX_BYTES) return { error: "too-large" };
  const result = await getCommerce().transfers.submitReceipt(account.id, reference, {
    file: new Uint8Array(await file.arrayBuffer()),
    amount: String(formData.get("amount") ?? ""),
    paidOn: String(formData.get("paidOn") ?? ""),
  });
  if (result.kind !== "submitted") return { error: result.kind };
  refresh();
  return { sent: Date.now() };
}
