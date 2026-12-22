import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMessages } from "../../../../packages/i18n/index";
import { getLocale } from "../../../../packages/i18n/server";
import { currentAccount } from "../../../../packages/identity/server";
import { getCommerce } from "../../../../packages/payments/server";
import { PrintedBookPage } from "../../../../packages/printing-pages/index";
import { payOrder } from "../../../stories/[id]/print/actions";

export async function generateMetadata(): Promise<Metadata> {
  const { printing } = getMessages(await getLocale());
  return { title: `${printing.metaTitle} · Stories Book` };
}

// One Printed Book order of the signed-in Parent. Anyone else's is a 404.
export default async function Page({ params }: { params: Promise<{ order: string }> }) {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const { order: orderId } = await params;
  const commerce = getCommerce();
  const order = await commerce.printing.of(account.id, orderId);
  if (!order) notFound();
  return (
    <PrintedBookPage
      order={order}
      methods={[...commerce.methods]}
      pay={payOrder.bind(null, order.id)}
      admin={account.admin}
    />
  );
}
