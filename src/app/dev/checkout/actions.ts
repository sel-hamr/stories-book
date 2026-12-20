"use server";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { currentAccount } from "../../../packages/identity/server";
import {
  MOCK_CHECKOUT_ACTIONS,
  type MockCheckoutAction,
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

function isMockCheckoutAction(value: unknown): value is MockCheckoutAction {
  return MOCK_CHECKOUT_ACTIONS.includes(value as MockCheckoutAction);
}

/** A mock checkout button: posts the provider's signed webhook to the real webhook route over HTTP. */
export async function sendMockWebhook(reference: string, formData: FormData) {
  if (!mockPaymentsEnabled()) notFound();
  const action = formData.get("action");
  const checkout = await getCheckouts().find(reference);
  if (!checkout || !isMockCheckoutAction(action)) notFound();
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const webhookUrl = `${protocol}://${host}/api/payments/webhook`;
  const response = await fetch(mockPaymentsFromEnv().webhookRequest(action, checkout, webhookUrl));
  redirect(`/dev/checkout/${encodeURIComponent(reference)}?sent=${response.status}`);
}
