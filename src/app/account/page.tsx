import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage } from "../../packages/account-pages/index";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getLocale());
  return { title: `${auth.account.metaTitle} · Stories Book` };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const account = await currentAccount();
  if (!account) {
    // An email link that failed lands here with ?error=; show it on the sign-in page.
    const { error } = await searchParams;
    redirect(error ? `/sign-in?error=${encodeURIComponent(error)}` : "/sign-in");
  }
  return <AccountPage name={account.name} email={account.email} />;
}
