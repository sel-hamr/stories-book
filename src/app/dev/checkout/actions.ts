"use server";

import { notFound, redirect } from "next/navigation";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import {
  isMockCheckoutAction,
  mockPaymentsEnabled,
  mockPaymentsFromEnv,
} from "../../../packages/payments/index";
import { getCheckouts, getCommerce } from "../../../packages/payments/server";

/** Starts a Pro monthly checkout for the signed-in Account and opens it (the Account page if Pro). */
export async function startTestCheckout() {
  if (!mockPaymentsEnabled()) notFound();
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const started = await getCommerce().buyPro(account.id, "monthly", {
    returnUrl: "/account?paid=1",
    locale: await getLocale(),
  });
  redirect(started.kind === "checkout" ? started.session.checkoutUrl : "/account");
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
  // A YouCan Pay checkout is answered on YouCan Pay's own route, as the real provider does.
  const route =
    checkout.method === "youcanpay" ? "/api/payments/youcanpay" : "/api/payments/webhook";
  const webhookUrl = new URL(route, origin).toString();
  const response = await fetch(mockPaymentsFromEnv().webhookRequest(action, checkout, webhookUrl));
  redirect(`/dev/checkout/${encodeURIComponent(reference)}?sent=${response.status}`);
}
