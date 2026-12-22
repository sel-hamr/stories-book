"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import type { MoveResult, OrderChange } from "../../../packages/printing/index";
import { field } from "../form";
import { adminForAction } from "../guard";

const REFUSED: Record<Exclude<MoveResult["kind"], "done">, string> = {
  "not-found": "No such order.",
  "wrong-status": "The order is not at that step any more: reload the page.",
  "tracking-required": "Give the carrier and the tracking number: they are emailed to the Parent.",
  "reason-required": "Give the reason: it is emailed to the Parent.",
  "cash-on-delivery": "Cash on delivery: mark Cash collected instead.",
  "not-cash-on-delivery": "Only for cash on delivery orders.",
};

function changeOf(formData: FormData): OrderChange | null {
  switch (field(formData, "to")) {
    case "printing":
      return { to: "printing" };
    case "shipped":
      return {
        to: "shipped",
        carrier: field(formData, "carrier"),
        trackingNumber: field(formData, "trackingNumber"),
      };
    case "delivered":
      return { to: "delivered" };
    case "cash-collected":
      return { to: "cash-collected" };
    case "cancelled":
      return {
        to: "cancelled",
        reason: field(formData, "reason"),
        parcelRefused: formData.get("parcelRefused") === "on",
      };
    default:
      return null;
  }
}

const mad = (minor: number) => `${(minor / 100).toFixed(2)} MAD`;

/** Moves a Printed Book order on; the Parent is emailed. */
export async function movePrintedBook(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const change = changeOf(formData);
  if (!change) return { error: "Unknown step." };
  const result = await getAdmin().movePrintedBook(actor, field(formData, "orderId"), change);
  if (result.kind !== "done") return { error: REFUSED[result.kind] };
  refresh();
  const refund = result.refundDueMinor > 0 ? ` Refund ${mad(result.refundDueMinor)} by hand.` : "";
  return { ok: `Done: the Parent was emailed.${refund}` };
}
