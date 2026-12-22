"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  type PurchaseResult,
} from "../../packages/payments/index";
import { getCommerce } from "../../packages/payments/server";

const RETURN_URL = "/account?paid=1";

async function signedInId(): Promise<string> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  return account.id;
}

/** What the client sent, checked: card unless it is another known method. */
const methodOf = (value: unknown): PaymentMethod =>
  PAYMENT_METHODS.includes(value as PaymentMethod) ? (value as PaymentMethod) : "card";

async function purchaseOptions(method: unknown) {
  const forwarded = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    returnUrl: RETURN_URL,
    locale: await getLocale(),
    method: methodOf(method),
    customerIp: forwarded || undefined,
  };
}

function go(result: PurchaseResult): void {
  if (result.kind === "checkout") redirect(result.session.checkoutUrl);
  refresh();
}

/**
 * Starts a Pro checkout (or the next prepaid period); the Parent goes to the payment page, or to
 * the transfer page with the RIB.
 */
export async function buyPro(period: "monthly" | "yearly", method: PaymentMethod): Promise<void> {
  const id = await signedInId();
  const checked = period === "yearly" ? "yearly" : "monthly";
  go(await getCommerce().buyPro(id, checked, await purchaseOptions(method)));
}

/** Starts a checkout for a Credit Pack. */
export async function buyCreditPack(packId: string, method: PaymentMethod): Promise<void> {
  const id = await signedInId();
  go(await getCommerce().buyCreditPack(id, packId, await purchaseOptions(method)));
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
