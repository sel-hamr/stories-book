import type { Metadata } from "next";
import { VerifyEmailPage } from "../../packages/account-pages/index";

export const metadata: Metadata = { title: "Check your inbox · Stories Book" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  return <VerifyEmailPage email={email} />;
}
