import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage } from "../../packages/account-pages/index";
import { getBilling } from "../../packages/billing/server";
import { getChildren } from "../../packages/children/server";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import { createChildProfile, deleteChildProfile, updateChildProfile } from "./actions";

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
  const billing = getBilling();
  const [entitlements, balance, shortStoryCost, childProfiles] = await Promise.all([
    billing.entitlements(account.id),
    billing.balance(account.id),
    billing.costOf(["story-short"]),
    getChildren().list(account.id),
  ]);
  return (
    <AccountPage
      name={account.name}
      email={account.email}
      planName={entitlements.plan.name}
      balance={balance}
      shortStoryCost={shortStoryCost}
      childProfiles={childProfiles}
      childProfileCap={entitlements.childProfileCap}
      childProfileActions={{
        create: createChildProfile,
        update: updateChildProfile,
        remove: deleteChildProfile,
      }}
    />
  );
}
