import type { Metadata } from "next";
import { ForgotPasswordPage } from "../../packages/account-pages/index";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getLocale());
  return { title: `${auth.forgot.metaTitle} · Stories Book` };
}

export default function Page() {
  return <ForgotPasswordPage />;
}
