"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import type { DecideResult } from "../../../packages/payments/index";
import { field } from "../form";
import { adminForAction } from "../guard";

const REFUSED: Record<Exclude<DecideResult["kind"], "done">, string> = {
  "not-found": "No such transfer.",
  "already-decided": "Already validated or rejected.",
  "no-receipt": "No receipt was uploaded yet.",
  "reason-required": "Give the reason: it is emailed to the Parent.",
  "already-subscribed":
    "This Account has a card Subscription since: reject this transfer and refund the money.",
  "order-closed":
    "This Printed Book order was cancelled or paid another way since: reject this transfer and refund the money.",
};

function answer(result: DecideResult, ok: string): ActionState {
  if (result.kind !== "done") return { error: REFUSED[result.kind] };
  refresh();
  return { ok };
}

export async function validateTransfer(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const result = await getAdmin().validateTransfer(actor, field(formData, "reference"));
  return answer(result, "Validated: the purchase is granted and the Parent emailed.");
}

export async function rejectTransfer(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const reference = field(formData, "reference");
  const result = await getAdmin().rejectTransfer(actor, reference, field(formData, "reason"));
  return answer(result, "Rejected: the Parent was emailed the reason.");
}
