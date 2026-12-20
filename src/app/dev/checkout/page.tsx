import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { mockPaymentsEnabled } from "../../../packages/payments/index";
import { startTestCheckout } from "./actions";
import { StartTestCheckoutView } from "./views";

export async function generateMetadata(): Promise<Metadata> {
  const { devCheckout } = getMessages(await getLocale());
  return { title: `${devCheckout.metaTitle} · Stories Book` };
}

// Development only: starts a mock checkout by hand until billing pages exist.
export default async function Page() {
  if (!mockPaymentsEnabled()) notFound();
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  return <StartTestCheckoutView start={startTestCheckout} />;
}
