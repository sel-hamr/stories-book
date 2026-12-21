import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { currentAccount } from "../../packages/identity/server";
import { getNotifications } from "../../packages/notifications/server";
import { getStories } from "../../packages/stories/server";
import { StoriesPage } from "../../packages/story-pages/index";
import { markNotificationsRead } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { stories } = getMessages(await getLocale());
  return { title: `${stories.metaTitle} · Stories Book` };
}

export default async function Page() {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const [stories, notifications] = await Promise.all([
    getStories().list(account.id),
    getNotifications().unread(account.id),
  ]);
  return (
    <StoriesPage
      stories={stories}
      notifications={notifications}
      markAllRead={markNotificationsRead}
    />
  );
}
