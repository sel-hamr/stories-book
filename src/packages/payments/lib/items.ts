import type { SubscriptionPeriod } from "../../billing/index";

/**
 * What a Checkout buys, recorded on it as text so the purchase is applied as it was priced:
 * `subscription:<planVersionId>:<period>` or `credit-pack:<packId>:<credits>`.
 */
export type CheckoutItem =
  | { kind: "subscription"; planVersionId: number; period: SubscriptionPeriod }
  | { kind: "credit-pack"; packId: string; credits: number };

export function itemText(item: CheckoutItem): string {
  return item.kind === "subscription"
    ? `subscription:${item.planVersionId}:${item.period}`
    : `credit-pack:${item.packId}:${item.credits}`;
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
  return null;
}
