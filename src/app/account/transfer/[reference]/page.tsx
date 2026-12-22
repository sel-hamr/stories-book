import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TransferPage, transferView } from "../../../../packages/account-pages/index";
import { getMessages } from "../../../../packages/i18n/index";
import { getLocale } from "../../../../packages/i18n/server";
import { currentAccount } from "../../../../packages/identity/server";
import { getCommerce } from "../../../../packages/payments/server";
import { submitReceipt } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { transfer } = getMessages(await getLocale());
  return { title: `${transfer.metaTitle} · Stories Book` };
}

// One bank transfer of the signed-in Parent: the RIB, the reference, its status and the receipt
// upload. Anyone else's reference is a 404.
export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const { reference } = await params;
  const commerce = getCommerce();
  const transfer = await commerce.transfers.of(account.id, reference);
  const view = transfer && transferView(transfer);
  if (!view || !commerce.bank) notFound();
  return (
    <TransferPage
      transfer={view}
      bank={commerce.bank}
      submit={submitReceipt.bind(null, view.reference)}
      admin={account.admin}
    />
  );
}
