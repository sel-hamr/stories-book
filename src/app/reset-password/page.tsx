import type { Metadata } from "next";
import { ResetPasswordPage } from "../../packages/account-pages/index";

export const metadata: Metadata = { title: "Choose a new password · Stories Book" };

type Search = Promise<{ token?: string; error?: string }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const { token, error } = await searchParams;
  return <ResetPasswordPage token={token} linkError={error} />;
}
