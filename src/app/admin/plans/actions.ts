"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import {
  type PlanDraft,
  PRICE_NOTICE_DAYS,
  STORY_LENGTHS,
  type StoryLength,
} from "../../../packages/billing/index";
import { field } from "../form";
import { adminForAction } from "../guard";

const done = (ok: string): ActionState => {
  refresh();
  return { ok };
};

function draftOf(formData: FormData): PlanDraft {
  const number = (name: string) => Number(field(formData, name));
  return {
    priceMonthlyMinor: number("priceMonthlyMinor"),
    priceYearlyMinor: number("priceYearlyMinor"),
    welcomeCredits: number("welcomeCredits"),
    monthlyCredits: number("monthlyCredits"),
    childProfileCap: number("childProfileCap"),
    printedBookDiscountPercent: number("printedBookDiscountPercent"),
    printedBookPriceMinor: number("printedBookPriceMinor"),
    hd: formData.get("hd") === "on",
    narration: formData.get("narration") === "on",
    cleanPdf: formData.get("cleanPdf") === "on",
    storyLengths: formData
      .getAll("storyLengths")
      .map(String)
      .filter((length): length is StoryLength => STORY_LENGTHS.includes(length as StoryLength)),
  };
}

export async function saveDraft(planId: string, _state: ActionState, formData: FormData) {
  const actor = await adminForAction();
  const result = await getAdmin().saveDraft(actor, planId, draftOf(formData));
  if (result.kind === "saved") return done(`Draft v${result.version.version} saved.`);
  return { error: result.kind === "invalid" ? `Check ${result.field}.` : "No such Plan." };
}

export async function publishPlan(planId: string, _state: ActionState, _formData: FormData) {
  const actor = await adminForAction();
  const result = await getAdmin().publishPlan(actor, planId);
  if (result.kind === "published") return done(`v${result.version.version} published.`);
  return { error: "No draft to publish." };
}

async function migrationOf(formData: FormData) {
  const emails = field(formData, "emails").split(/[\s,;]+/);
  const accountIds = await getAdmin().accountIdsByEmail(emails);
  return { accountIds, planVersionId: Number(field(formData, "planVersionId")) };
}

export async function previewMigration(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await adminForAction();
  const { accountIds, planVersionId } = await migrationOf(formData);
  const preview = await getAdmin().previewMigration(accountIds, planVersionId);
  const increase = preview.priceIncrease
    ? ` Price rises: Parents are emailed, it applies in ${PRICE_NOTICE_DAYS} days.`
    : "";
  return { ok: `${preview.affected} Account(s) would move.${increase}` };
}

export async function migrate(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await adminForAction();
  const { accountIds, planVersionId } = await migrationOf(formData);
  const result = await getAdmin().migrate(actor, accountIds, planVersionId);
  if (result.kind !== "migrated") return { error: "Pick a published version." };
  return done(
    `${result.immediate.length} moved now, ${result.scheduled.length} in ${PRICE_NOTICE_DAYS} days (emailed).`,
  );
}

export async function setCreditCost(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await adminForAction();
  const result = await getAdmin().setCreditCost(
    actor,
    field(formData, "action"),
    Number(field(formData, "credits")),
  );
  return result.kind === "done"
    ? done("Saved.")
    : { error: "A whole number of Credits, 0 or more." };
}

export async function saveCreditPack(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const result = await getAdmin().saveCreditPack(actor, {
    id: field(formData, "id"),
    credits: Number(field(formData, "credits")),
    priceMinor: Number(field(formData, "priceMinor")),
    active: formData.get("active") === "on",
  });
  return result.kind === "done" ? done("Saved.") : { error: "Check the id, Credits and price." };
}
