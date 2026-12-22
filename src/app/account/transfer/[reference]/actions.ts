"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ReceiptState } from "../../../../packages/account-pages/index";
import { currentAccount } from "../../../../packages/identity/server";
import { RECEIPT_MAX_BYTES } from "../../../../packages/payments/index";
import { getCommerce } from "../../../../packages/payments/server";

/** "99", "99.00" or "99,5" MAD → centimes; null when empty, NaN when not an amount. */
function centimes(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (!text) return null;
  return /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : Number.NaN;
}

/** The signed-in Parent uploads the receipt of their own transfer. */
export async function submitReceipt(
  reference: string,
  _state: ReceiptState,
  formData: FormData,
): Promise<ReceiptState> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const file = formData.get("receipt");
  if (!(file instanceof File) || file.size === 0) return { error: "invalid-file" };
  if (file.size > RECEIPT_MAX_BYTES) return { error: "too-large" };
  const result = await getCommerce().transfers.submitReceipt(account.id, reference, {
    file: new Uint8Array(await file.arrayBuffer()),
    amountMinor: centimes(formData.get("amount")),
    paidOn: String(formData.get("paidOn") ?? "") || null,
  });
  if (result.kind !== "submitted") return { error: result.kind };
  refresh();
  return { sent: Date.now() };
}
