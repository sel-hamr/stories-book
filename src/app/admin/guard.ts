import { notFound, redirect } from "next/navigation";
import type { AdminIdentity } from "../../packages/identity/accounts";
import { currentAdminAccess } from "../../packages/identity/server";

/**
 * The Admin of this request, once their session passed TOTP. Pages redirect to the 2FA gate (or
 * sign-in); a Parent gets a 404, so the panel isn't advertised.
 */
export async function requireAdmin(): Promise<AdminIdentity> {
  const access = await currentAdminAccess();
  if (access.kind === "admin") return access.admin;
  if (access.kind === "signed-out") redirect("/sign-in");
  if (access.kind === "not-admin") notFound();
  redirect("/admin");
}

/** The same check for server actions: refuses instead of redirecting. */
export async function adminForAction(): Promise<AdminIdentity> {
  const access = await currentAdminAccess();
  if (access.kind !== "admin") throw new Error("Admin with 2FA required");
  return access.admin;
}
