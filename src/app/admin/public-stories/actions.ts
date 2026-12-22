"use server";

import { refresh } from "next/cache";
import type { ModerateResult } from "../../../packages/admin/index";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import { field } from "../form";
import { adminForAction } from "../guard";

const ERRORS: Record<Exclude<ModerateResult["kind"], "done">, string> = {
  "reason-required": "A reason is required.",
  "not-found": "This Public Story no longer exists.",
  unchanged: "Nothing to change.",
};

function answer(result: ModerateResult, ok: string): ActionState {
  if (result.kind !== "done") return { error: ERRORS[result.kind] };
  refresh();
  return { ok };
}

export async function markReviewed(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await adminForAction();
  return answer(await getAdmin().markReviewed(actor, field(formData, "seriesId")), "Reviewed.");
}

export async function hidePublicStory(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const result = await getAdmin().hidePublicStory(
    actor,
    field(formData, "seriesId"),
    field(formData, "reason"),
  );
  return answer(result, "Hidden; the owner was emailed.");
}

export async function restorePublicStory(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  return answer(
    await getAdmin().restorePublicStory(
      actor,
      field(formData, "seriesId"),
      field(formData, "reason"),
    ),
    "Restored.",
  );
}
