// Server-safe: the page builds the view the client TransferPage renders.

/** One bank transfer as the Parent sees it, prepared by the page. */
export interface TransferView {
  reference: string;
  amountMinor: number;
  purchase:
    | { kind: "pro"; period: "monthly" | "yearly" }
    | { kind: "pack"; credits: number }
    | { kind: "book"; orderId: string };
  status: "awaiting-receipt" | "in-review" | "validated" | "rejected";
  rejectionReason: string | null;
}

/** The Parent's view of a transfer from the payments module's, or null for an unknown item. */
export function transferView(transfer: {
  reference: string;
  amountMinor: number;
  purchase:
    | { kind: "subscription"; period: "monthly" | "yearly" }
    | { kind: "credit-pack"; credits: number }
    | { kind: "printed-book"; orderId: string }
    | null;
  status: TransferView["status"];
  rejectionReason: string | null;
}): TransferView | null {
  const { purchase } = transfer;
  if (!purchase) return null;
  return {
    reference: transfer.reference,
    amountMinor: transfer.amountMinor,
    purchase:
      purchase.kind === "subscription"
        ? { kind: "pro", period: purchase.period }
        : purchase.kind === "credit-pack"
          ? { kind: "pack", credits: purchase.credits }
          : { kind: "book", orderId: purchase.orderId },
    status: transfer.status,
    rejectionReason: transfer.rejectionReason,
  };
}
