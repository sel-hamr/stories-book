"use client";

import { useState } from "react";
import { useMessages } from "../../i18n/client";
import { authClient } from "../../identity/client";
import { Field, FormMessage, SubmitButton } from "./fields";
import { useSubmit } from "./use-submit";

/** The second sign-in step: the authenticator app's 6-digit code, or one backup code. */
export function TwoFactorForm({ onVerified }: { onVerified: () => void }) {
  const text = useMessages().auth.twoFactor;
  const [backup, setBackup] = useState(false);
  const { busy, error, onSubmit } = useSubmit(
    ({ code, trustDevice }) =>
      backup
        ? authClient.twoFactor.verifyBackupCode({ code: (code ?? "").trim() })
        : authClient.twoFactor.verifyTotp({
            code: (code ?? "").replace(/\s/g, ""),
            trustDevice: trustDevice === "on",
          }),
    onVerified,
  );
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormMessage tone="info">{backup ? text.backupLead : text.lead}</FormMessage>
      <Field
        key={backup ? "backup" : "totp"}
        label={backup ? text.backupCode : text.code}
        name="code"
        autoComplete="one-time-code"
      />
      {!backup && (
        <label className="flex items-center gap-3 text-[14px]">
          <input
            type="checkbox"
            name="trustDevice"
            className="size-4 accent-forest dark:accent-sun"
          />
          {text.trustDevice}
        </label>
      )}
      <FormMessage tone="error">{error}</FormMessage>
      <SubmitButton busy={busy}>{text.submit}</SubmitButton>
      <button
        type="button"
        onClick={() => setBackup((on) => !on)}
        className="w-full text-center text-[14px] underline"
      >
        {backup ? text.useApp : text.useBackup}
      </button>
    </form>
  );
}
