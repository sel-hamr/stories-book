import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBilling } from "../../../packages/billing/server";
import { getChildren } from "../../../packages/children/server";
import { getMessages } from "../../../packages/i18n/index";
import { getLocale } from "../../../packages/i18n/server";
import { currentAccount } from "../../../packages/identity/server";
import { PHOTO_PROVIDER } from "../../../packages/stories/index";
import { NewStoryPage } from "../../../packages/story-pages/index";
import { createStory } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  const { stories } = getMessages(await getLocale());
  return { title: `${stories.create.metaTitle} · Stories Book` };
}

export default async function Page() {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const billing = getBilling();
  const [entitlements, balance, profiles, locale] = await Promise.all([
    billing.entitlements(account.id),
    billing.balance(account.id),
    getChildren().list(account.id),
    getLocale(),
  ]);
  const costs = await Promise.all(
    entitlements.storyLengths.map(async (length) => ({
      length,
      cost: await billing.costOf([`story-${length}`]),
    })),
  );
  return (
    <NewStoryPage
      action={createStory}
      starrable={profiles
        .filter((child) => !child.readOnly)
        .map((child) => ({ id: child.id, firstName: child.firstName }))}
      costs={costs}
      balance={balance.total}
      language={locale}
      provider={PHOTO_PROVIDER}
    />
  );
}
