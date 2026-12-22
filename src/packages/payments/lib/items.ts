import type { SubscriptionPeriod } from "../../billing/index";

/**
 * What a Checkout buys, recorded on it as text so the purchase is applied as it was priced:
 * `subscription:<planVersionId>:<period>`, `credit-pack:<packId>:<credits>` or
 * `printed-book:<orderId>` (the full price, or the deposit for cash on delivery).
 */
export type CheckoutItem =
  | { kind: "subscription"; planVersionId: number; period: SubscriptionPeriod }
  | { kind: "credit-pack"; packId: string; credits: number }
  | { kind: "printed-book"; orderId: string };

export function itemText(item: CheckoutItem): string {
  if (item.kind === "subscription") return `subscription:${item.planVersionId}:${item.period}`;
  if (item.kind === "credit-pack") return `credit-pack:${item.packId}:${item.credits}`;
  return `printed-book:${item.orderId}`;
}

/** The purchase a Checkout's item stands for, or null for any other item (e.g. a test one). */
export function parseItem(text: string): CheckoutItem | null {
  const [kind, id, detail] = text.split(":");
  if (kind === "subscription" && (detail === "monthly" || detail === "yearly")) {
    const planVersionId = Number(id);
    return Number.isInteger(planVersionId) ? { kind, planVersionId, period: detail } : null;
  }
  if (kind === "credit-pack" && id) {
    const credits = Number(detail);
    return Number.isInteger(credits) && credits > 0 ? { kind, packId: id, credits } : null;
  }
  if (kind === "printed-book" && id && detail === undefined) return { kind, orderId: id };
  return null;
}
