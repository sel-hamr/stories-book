"use server";

import { refresh } from "next/cache";
import { getAdmin } from "../../../packages/admin/server";
import type { ActionState } from "../../../packages/admin-pages/index";
import type { CatalogueKind } from "../../../packages/catalogue/index";
import { adminForAction } from "../guard";

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

const INVALID: Record<string, string> = {
  kind: "Unknown list.",
  id: "Id: lowercase letters, digits and dashes.",
  labels: "A label in French, English and Arabic, 80 characters at most.",
  prompt: "The AI prompt is required (600 characters at most).",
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
