"use server";

import { refresh } from "next/cache";
import type { ChildFormState } from "../../packages/account-pages/index";
import type { ChildProfileInput } from "../../packages/children/index";
import { getChildren } from "../../packages/children/server";
import { currentAccount } from "../../packages/identity/server";

function inputOf(formData: FormData): ChildProfileInput {
  const field = (name: string) => String(formData.get(name) ?? "");
  return {
    firstName: field("firstName"),
    birthDate: field("birthDate"),
    preferences: field("preferences"),
  };
}

async function signedInId(): Promise<string> {
  const account = await currentAccount();
  if (!account) throw new Error("Not signed in");
  return account.id;
}

/** Adds a Child Profile to the signed-in Account, within its Plan's cap. */
export async function createChildProfile(
  _state: ChildFormState,
  formData: FormData,
): Promise<ChildFormState> {
  const result = await getChildren().create(await signedInId(), inputOf(formData));
  if (result.kind === "created") {
    refresh();
    return { saved: Date.now() };
  }
  return { error: result.kind === "invalid" ? result.field : result.kind };
}

/** Edits one of the signed-in Account's Child Profiles. */
export async function updateChildProfile(
  id: string,
  _state: ChildFormState,
  formData: FormData,
): Promise<ChildFormState> {
  const result = await getChildren().update(await signedInId(), id, inputOf(formData));
  if (result.kind === "updated") {
    refresh();
    return { saved: Date.now() };
  }
  return { error: result.kind === "invalid" ? result.field : result.kind };
}

/** Deletes one of the signed-in Account's Child Profiles. */
export async function deleteChildProfile(id: string): Promise<void> {
  await getChildren().remove(await signedInId(), id);
  refresh();
}
