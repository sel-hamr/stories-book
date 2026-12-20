import type { Metadata } from "next";
import { connection } from "next/server";
import { SignUpPage } from "../../packages/account-pages/index";
import { googleSignInEnabled } from "../../packages/identity/server";

export const metadata: Metadata = { title: "Create your Account · Stories Book" };

export default async function Page() {
  // Read the Google env at request time, not at build time.
  await connection();
  return <SignUpPage google={googleSignInEnabled()} />;
}
