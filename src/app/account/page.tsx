import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage, type PlanSummary } from "../../packages/account-pages/index";
import { getBilling } from "../../packages/billing/server";
import { getChildren } from "../../packages/children/server";
import { systemClock } from "../../packages/clock/index";
import { createConsents } from "../../packages/consents/index";
import { getDatabase } from "../../packages/db/index";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import { transferPageUrl } from "../../packages/payments/index";
import { getCommerce } from "../../packages/payments/server";
import { PrintedBooksList } from "../../packages/printing-pages/index";
import { createChildProfile, deleteChildProfile, updateChildProfile } from "./actions";
import { buyCreditPack, buyPro, cancelSubscription, resumeSubscription } from "./billing-actions";
import { deleteOwnAccount } from "./privacy-actions";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getLocale());
  return { title: `${auth.account.metaTitle} · Stories Book` };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; paid?: string }>;
}) {
  const account = await currentAccount();
  const { error, paid } = await searchParams;
  if (!account) {
    // An email link that failed lands here with ?error=; show it on the sign-in page.
    redirect(error ? `/sign-in?error=${encodeURIComponent(error)}` : "/sign-in");
  }
  const billing = getBilling();
  const consents = createConsents({ db: getDatabase(), clock: systemClock });
  const commerce = getCommerce();
  const transferText = getMessages(await getLocale()).transfer;
  const [
    entitlements,
    balance,
    shortStoryCost,
    childProfiles,
    subscription,
    pro,
    packs,
    given,
    transfers,
    printedBooks,
  ] = await Promise.all([
    billing.entitlements(account.id),
    billing.balance(account.id),
    billing.costOf(["story-short"]),
    getChildren().list(account.id),
    commerce.subscription(account.id),
    billing.publishedVersion("pro"),
    billing.creditPacks(),
    consents.list(account.id),
    commerce.transfers.ofAccount(account.id),
    commerce.printing.ofAccount(account.id),
  ]);
  const plan: PlanSummary = {
    planName: entitlements.plan.name,
    subscription: subscription && {
      paidUntil: subscription.paidUntil,
      amountMinor: subscription.amountMinor,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      graceEndsAt: subscription.renewal?.graceEndsAt ?? null,
      period: subscription.period,
      prepaid: subscription.prepaid,
    },
    methods: [...commerce.methods],
    transfers: transfers.map((transfer) => ({
      reference: transfer.reference,
      amountMinor: transfer.amountMinor,
      status: transferText.status[transfer.status],
      href: transferPageUrl(transfer.reference),
    })),
    pro: {
      monthlyMinor: pro.priceMonthlyMinor,
      yearlyMinor: pro.priceYearlyMinor,
      credits: pro.monthlyCredits,
      children: pro.childProfileCap,
    },
    pack: packs[0] ?? null,
    returned: paid === "1",
  };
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
      plan={plan}
      planActions={{
        buyPro,
        buyPack: buyCreditPack,
        cancel: cancelSubscription,
        resume: resumeSubscription,
      }}
      consents={given.map((consent) => ({
        id: consent.id,
        type: consent.type,
        createdAt: consent.createdAt,
        provider:
          typeof consent.details.provider === "string" ? consent.details.provider : undefined,
        firstName:
          typeof consent.details.firstName === "string" ? consent.details.firstName : undefined,
      }))}
      privacyActions={{ deleteAccount: deleteOwnAccount }}
      printedBooks={printedBooks.length > 0 && <PrintedBooksList orders={printedBooks} />}
      admin={account.admin}
    />
  );
}
