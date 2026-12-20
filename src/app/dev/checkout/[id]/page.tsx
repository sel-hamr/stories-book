import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "../../../../packages/i18n/index";
import { getLocale } from "../../../../packages/i18n/server";
import { currentAccount } from "../../../../packages/identity/server";
import { mockPaymentsEnabled } from "../../../../packages/payments/index";
import { getCheckouts } from "../../../../packages/payments/server";
import { sendMockWebhook } from "../actions";
import { MockCheckoutView } from "../views";

export async function generateMetadata(): Promise<Metadata> {
  const { devCheckout } = getMessages(await getLocale());
  return { title: `${devCheckout.metaTitle} · Stories Book` };
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> };

// The mock provider's checkout page (PAYMENTS_MODE=mock, never in production), for the
// Account that started the checkout only.
export default async function Page({ params, searchParams }: Props) {
  if (!mockPaymentsEnabled()) notFound();
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const [{ id }, { sent }] = await Promise.all([params, searchParams]);
  const checkout = await getCheckouts().find(id);
  if (!checkout || checkout.accountId !== account.id) notFound();
  return (
    <MockCheckoutView
      checkout={checkout}
      sent={sent}
      send={sendMockWebhook.bind(null, checkout.reference)}
    />
  );
}
