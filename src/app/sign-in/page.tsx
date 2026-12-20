import type { Metadata } from "next";
import { SignInPage } from "../../packages/account-pages/index";
import { getDatabase } from "../../packages/db/index";
import { getMessages } from "../../packages/i18n/index";
import { getLocale } from "../../packages/i18n/server";
import { devLoginEnabled, listTestAccounts } from "../../packages/identity/dev-login";
import { googleSignInEnabled } from "../../packages/identity/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getLocale());
  return { title: `${auth.signIn.metaTitle} · Stories Book` };
}

type Search = Promise<{ error?: string; notice?: string }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const { error, notice } = await searchParams;
  const testAccounts = devLoginEnabled() ? await listTestAccounts(getDatabase()) : undefined;
  return (
    <SignInPage
      google={googleSignInEnabled()}
      linkError={error}
      notice={notice}
      testAccounts={testAccounts}
    />
  );
}
