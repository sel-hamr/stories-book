"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import { CATALOGUE_LIMITS, type CatalogueKind } from "../../../packages/catalogue/index";
import { field } from "../form";
import { adminForAction } from "../guard";

const INVALID: Record<string, string> = {
  kind: "Unknown list.",
  id: `Id: lowercase letters, digits and dashes, ${CATALOGUE_LIMITS.maxId} at most.`,
  labels: `A label in French, English and Arabic, ${CATALOGUE_LIMITS.maxLabel} characters at most.`,
  prompt: `The AI prompt is required (${CATALOGUE_LIMITS.maxPrompt} characters at most).`,
};

export async function saveCatalogueItem(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const result = await getAdmin().saveCatalogueItem(actor, {
    kind: field(formData, "kind") as CatalogueKind,
    id: field(formData, "id"),
    labels: {
      fr: field(formData, "label-fr"),
      en: field(formData, "label-en"),
      ar: field(formData, "label-ar"),
    },
    prompt: field(formData, "prompt"),
  });
  if (result.kind === "invalid") return { error: INVALID[result.field] };
  refresh();
  return { ok: "Saved." };
}

export async function setCatalogueItemActive(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await adminForAction();
  const active = field(formData, "active") === "true";
  const result = await getAdmin().setCatalogueItemActive(
    actor,
    field(formData, "kind") as CatalogueKind,
    field(formData, "id"),
    active,
  );
  if (result.kind !== "done") return { error: "Not found." };
  refresh();
  return { ok: active ? "Back on offer." : "Retired." };
}
