"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import type { PurchaseResult } from "../../packages/payments/index";
import { getCommerce } from "../../packages/payments/server";

const RETURN_URL = "/account?paid=1";

async function signedInId(): Promise<string> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  return account.id;
}

function go(result: PurchaseResult): void {
  if (result.kind === "checkout") redirect(result.session.checkoutUrl);
  refresh();
}

/** Starts a card checkout for Pro; the Parent goes to the payment page. */
export async function buyPro(period: "monthly" | "yearly"): Promise<void> {
  const id = await signedInId();
  const locale = await getLocale();
  go(await getCommerce().buyPro(id, period, { returnUrl: RETURN_URL, locale }));
}

/** Starts a card checkout for a Credit Pack. */
export async function buyCreditPack(packId: string): Promise<void> {
  const id = await signedInId();
  const locale = await getLocale();
  go(await getCommerce().buyCreditPack(id, packId, { returnUrl: RETURN_URL, locale }));
}

/** Cancels at period end: Pro stays until then. */
export async function cancelSubscription(): Promise<void> {
  await getCommerce().cancel(await signedInId());
  refresh();
}

export async function resumeSubscription(): Promise<void> {
  await getCommerce().resume(await signedInId());
  refresh();
}
