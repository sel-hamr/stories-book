"use client";

import type { Transfer } from "../../payments/index";
import { ActionForm, type AdminAction } from "./action-form";
import { AdminFrame } from "./admin-frame";
import { INPUT, LABEL, mad, TABLE, when } from "./styles";

export interface PaymentActions {
  validate: AdminAction;
  reject: AdminAction;
}

function purchaseOf(transfer: Transfer): string {
  const { purchase } = transfer;
  if (!purchase) return "Unknown item";
  if (purchase.kind === "subscription") return `Pro, ${purchase.period}`;
  if (purchase.kind === "credit-pack") return `Credit Pack (${purchase.credits} Credits)`;
  return `Printed Book ${purchase.orderId}`;
}

/** The Pending payments queue: bank transfer receipts to validate or reject, oldest first. */
export function AdminPaymentsPage({
  pending,
  actions,
}: {
  pending: Transfer[];
  actions: PaymentActions;
}) {
  return (
    <AdminFrame
      area="/admin/payments"
      title="Pending payments"
      lead="Bank transfers with a receipt. Check the money arrived on the account, then validate or reject with a reason. Parents are promised 24–48h."
    >
      <table className={TABLE}>
        <thead>
          <tr>
            <th>Receipt sent</th>
            <th>Reference</th>
            <th>Account</th>
            <th>For</th>
            <th>Amount due</th>
            <th>Parent says</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          {pending.map((transfer) => (
            <tr key={transfer.reference} className="align-top">
              <td>{when(transfer.submittedAt)}</td>
              <td>
                <a
                  className="font-mono underline"
                  href={`/admin/payments/${encodeURIComponent(transfer.reference)}/receipt`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {transfer.reference}
                </a>
              </td>
              <td>
                <a className="underline" href={`/admin/accounts?id=${transfer.accountId}`}>
                  {transfer.accountId.slice(0, 8)}
                </a>
              </td>
              <td>{purchaseOf(transfer)}</td>
              <td className="tabular-nums">{mad(transfer.amountMinor)}</td>
              <td className="text-muted-foreground tabular-nums">
                {transfer.declaredAmountMinor === null ? "—" : mad(transfer.declaredAmountMinor)}
                {transfer.declaredPaidOn ? `, ${transfer.declaredPaidOn}` : ""}
              </td>
              <td className="min-w-[260px] space-y-3">
                <ActionForm
                  action={actions.validate}
                  submit="Validate"
                  confirm={`Validate ${transfer.reference}? The purchase is granted at once.`}
                >
                  <input type="hidden" name="reference" value={transfer.reference} />
                </ActionForm>
                <ActionForm action={actions.reject} submit="Reject" danger>
                  <input type="hidden" name="reference" value={transfer.reference} />
                  <label className="block">
                    <span className={LABEL}>Reason (emailed to the Parent)</span>
                    <input name="reason" required className={INPUT} />
                  </label>
                </ActionForm>
              </td>
            </tr>
          ))}
          {pending.length === 0 && (
            <tr>
              <td colSpan={7} className="text-muted-foreground">
                No payment to review.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </AdminFrame>
  );
}
