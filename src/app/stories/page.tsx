import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import { getNotifications } from "../../packages/notifications/server";
import { PHOTO_PROVIDER } from "../../packages/stories/index";
import { getStories } from "../../packages/stories/server";
import { StoriesPage } from "../../packages/story-pages/index";
import { createStory, markNotificationsRead } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { stories } = getMessages(await getLocale());
  return { title: `${stories.metaTitle} · Stories Book` };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const service = getStories();
  const [stories, notifications, choices, locale, params] = await Promise.all([
    service.library(account.id),
    getNotifications().unread(account.id),
    service.choices(account.id),
    getLocale(),
    searchParams,
  ]);
  return (
    <StoriesPage
      series={stories}
      notifications={notifications}
      markAllRead={markNotificationsRead}
      creating={params.new !== undefined}
      create={{
        action: createStory,
        starrable: choices.starrable,
        costs: choices.lengths,
        balance: choices.balance.total,
        language: locale,
        provider: PHOTO_PROVIDER,
        hd: choices.hd,
        themes: choices.themes,
        styles: choices.styles,
        tones: choices.tones,
      }}
    />
  );
}
