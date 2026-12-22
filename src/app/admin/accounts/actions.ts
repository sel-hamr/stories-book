"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import {
  type OverrideFeatures,
  STORY_LENGTHS,
  type StoryLength,
} from "../../../packages/billing/index";
import { field } from "../form";
import { adminForAction } from "../guard";

const REFUSALS: Record<string, string> = {
  "reason-required": "A reason is required.",
  "not-found": "This Account no longer exists.",
  self: "Not on your own Account.",
  invalid: "Check the values.",
};

/** The action's outcome as a message; the page reloads on success. */
function answer(result: { kind: string }, ok: string): ActionState {
  if (result.kind === "done") {
    refresh();
    return { ok };
  }
  return { error: REFUSALS[result.kind] ?? "Refused." };
}

export async function giftCredits(accountId: string, _state: ActionState, formData: FormData) {
  const actor = await adminForAction();
  const credits = Number(field(formData, "credits"));
  const result = await getAdmin().giftCredits(actor, accountId, credits, field(formData, "reason"));
  return answer(result, `${credits} Credits gifted.`);
}

function overrideOf(formData: FormData): OverrideFeatures {
  const features: OverrideFeatures = {};
  for (const name of ["childProfileCap", "printedBookDiscountPercent"] as const) {
    const value = field(formData, name);
    if (value !== "") features[name] = Number(value);
  }
  for (const name of ["hd", "narration", "cleanPdf"] as const) {
    const value = field(formData, name);
    if (value !== "") features[name] = value === "true";
  }
  const lengths = formData
    .getAll("storyLengths")
    .map(String)
    .filter((length): length is StoryLength => STORY_LENGTHS.includes(length as StoryLength));
  if (lengths.length > 0) features.storyLengths = lengths;
  return features;
}

export async function setOverride(accountId: string, _state: ActionState, formData: FormData) {
  const actor = await adminForAction();
  const result = await getAdmin().setOverride(
    actor,
    accountId,
    overrideOf(formData),
    field(formData, "reason"),
  );
  return answer(result, "Override saved.");
}

export async function setBanned(accountId: string, _state: ActionState, formData: FormData) {
  const actor = await adminForAction();
  const banned = field(formData, "banned") === "true";
  const result = await getAdmin().setBanned(actor, accountId, banned, field(formData, "reason"));
  return answer(result, banned ? "Banned." : "Ban lifted.");
}

export async function setAdmin(accountId: string, _state: ActionState, formData: FormData) {
  const actor = await adminForAction();
  const admin = field(formData, "admin") === "true";
  const result = await getAdmin().setAdmin(actor, accountId, admin);
  return answer(result, admin ? "Admin granted." : "Admin revoked.");
}

export async function deleteAccount(accountId: string, _state: ActionState, formData: FormData) {
  const actor = await adminForAction();
  const result = await getAdmin().deleteAccount(actor, accountId, field(formData, "reason"));
  return answer(result, "Account deleted.");
}
