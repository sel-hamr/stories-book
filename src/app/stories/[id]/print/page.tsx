import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getBilling } from "../../../../packages/billing/server";
import { getMessages } from "../../../../packages/i18n/index";
import { getLocale } from "../../../../packages/i18n/server";
import { currentAccount } from "../../../../packages/identity/server";
import { getCommerce } from "../../../../packages/payments/server";
import { PrintedBookOrderPage } from "../../../../packages/printing-pages/index";
import { orderPrintedBook } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { printing } = getMessages(await getLocale());
  return { title: `${printing.metaTitle} · Stories Book` };
}

// Ordering a Printed Book of a finished Story of the signed-in Parent (or of several Chapters).
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const { id } = await params;
  const commerce = getCommerce();
  const chapters = await commerce.printing.chapters(account.id, id);
  if (!chapters?.some((chapter) => chapter.id === id)) notFound();
  const [price, entitlements] = await Promise.all([
    commerce.printing.price(account.id),
    getBilling().entitlements(account.id),
  ]);
  return (
    <PrintedBookOrderPage
      storyId={id}
      chapters={chapters}
      price={price}
      planName={entitlements.plan.name}
      methods={[...commerce.methods]}
      order={orderPrintedBook}
      admin={account.admin}
    />
  );
}
