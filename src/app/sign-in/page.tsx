import type { Metadata } from "next";
import { SignInPage } from "../../packages/account-pages/index";
import { googleSignInEnabled } from "../../packages/identity/server";

export const metadata: Metadata = { title: "Sign in · Stories Book" };

type Search = Promise<{ error?: string; notice?: string }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const { error, notice } = await searchParams;
  return <SignInPage google={googleSignInEnabled()} linkError={error} notice={notice} />;
}
