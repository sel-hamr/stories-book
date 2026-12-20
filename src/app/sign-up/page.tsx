import type { Metadata } from "next";
import { connection } from "next/server";
import { SignUpPage } from "../../packages/account-pages/index";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { googleSignInEnabled } from "../../packages/identity/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getLocale());
  return { title: `${auth.signUp.metaTitle} · Stories Book` };
}

export default async function Page() {
  // Read the Google env at request time, not at build time.
  await connection();
  return <SignUpPage google={googleSignInEnabled()} />;
}
