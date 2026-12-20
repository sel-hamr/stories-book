"use server";

import { notFound, redirect } from "next/navigation";
import { currentAccount } from "../../../packages/identity/server";
import {
  isMockCheckoutAction,
  mockPaymentsEnabled,
  mockPaymentsFromEnv,
} from "../../../packages/payments/index";
import { getCheckouts } from "../../../packages/payments/server";

/** Starts a test checkout (Pro monthly, 99 MAD) for the signed-in Account and opens it. */
export async function startTestCheckout() {
  if (!mockPaymentsEnabled()) notFound();
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const { checkoutUrl } = await getCheckouts().start({
    accountId: account.id,
    item: "pro-monthly",
    amountMinor: 9900,
    returnUrl: "/dev/checkout",
  });
  redirect(checkoutUrl);
}

/**
 * A mock checkout button: posts the provider's signed webhook to the real webhook route over
 * HTTP. Only the Account that started the checkout may press its buttons.
 */
export async function sendMockWebhook(reference: string, formData: FormData) {
  if (!mockPaymentsEnabled()) notFound();
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const action = formData.get("action");
  const checkout = await getCheckouts().find(reference);
  if (!checkout || checkout.accountId !== account.id || !isMockCheckoutAction(action)) notFound();
  // The app's own public origin, never the request's Host header (which the client controls).
  const origin = process.env.BETTER_AUTH_URL;
  if (!origin) throw new Error("BETTER_AUTH_URL must be set. See .env.example.");
  const webhookUrl = new URL("/api/payments/webhook", origin).toString();
  const response = await fetch(mockPaymentsFromEnv().webhookRequest(action, checkout, webhookUrl));
  redirect(`/dev/checkout/${encodeURIComponent(reference)}?sent=${response.status}`);
}
