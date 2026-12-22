"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import { adminForAction } from "../guard";

export async function refundGeneration(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const result = await getAdmin().refundGeneration(actor, String(formData.get("storyId") ?? ""));
  if (result.kind === "done") {
    refresh();
    return { ok: "Refunded." };
  }
  return {
    error: result.kind === "already-refunded" ? "Already refunded." : "This Story did not fail.",
  };
}
