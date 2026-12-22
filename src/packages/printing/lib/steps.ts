import type { OrderChange, PrintedBook, PrintedBookStatus } from "./types";

/** Where each change may start from. */
export const FROM: Record<OrderChange["to"], readonly PrintedBookStatus[]> = {
  printing: ["paid", "deposit-paid"],
  shipped: ["printing"],
  delivered: ["shipped"],
  "cash-collected": ["shipped"],
  cancelled: ["pending-payment", "paid", "deposit-paid", "printing", "shipped"],
};

/**
 * The changes an Admin may make to the order now, in order: Delivered for a book paid in full,
 * Cash collected for cash on delivery. Cancelled is offered while the order is open.
 */
export function nextSteps(order: Pick<PrintedBook, "status" | "payment">): OrderChange["to"][] {
  return (Object.keys(FROM) as OrderChange["to"][]).filter(
    (to) =>
      FROM[to].includes(order.status) &&
      !(to === "delivered" && order.payment === "cod") &&
      !(to === "cash-collected" && order.payment !== "cod"),
  );
}
