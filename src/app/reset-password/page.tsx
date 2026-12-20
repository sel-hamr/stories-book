import type { Metadata } from "next";
import { ResetPasswordPage } from "../../packages/account-pages/index";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getLocale());
  return { title: `${auth.reset.metaTitle} · Stories Book` };
}

type Search = Promise<{ token?: string; error?: string }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const { token, error } = await searchParams;
  return <ResetPasswordPage token={token} linkError={error} />;
}
