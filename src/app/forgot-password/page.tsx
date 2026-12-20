import type { Metadata } from "next";
import { ForgotPasswordPage } from "../../packages/account-pages/index";

export const metadata: Metadata = { title: "Forgot your password · Stories Book" };

export default function Page() {
  return <ForgotPasswordPage />;
}
