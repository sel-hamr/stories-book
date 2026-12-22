"use client";

import { AdminFrame } from "./admin-frame";
import { TwoFactorSetup, TwoFactorVerify } from "./two-factor-setup";

/** What an Admin sees until their session passed TOTP: set it up, or verify a code. */
export function AdminGatePage({
  step,
  hasPassword,
}: {
  step: "setup-2fa" | "verify-2fa";
  hasPassword: boolean;
}) {
  return (
    <AdminFrame
      area="/admin"
      title="Admin"
      lead="Two-factor authentication protects the admin panel."
    >
      {step === "setup-2fa" ? <TwoFactorSetup hasPassword={hasPassword} /> : <TwoFactorVerify />}
    </AdminFrame>
  );
}
