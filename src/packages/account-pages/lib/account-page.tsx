"use client";

import { useState } from "react";
import type { Balance } from "../../billing/index";
import type { ChildProfile } from "../../children/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { authClient } from "../../identity/client";
import { AuthShell } from "./auth-shell";
import { type ChildProfileActions, ChildProfiles } from "./child-profiles";
import { CreditsBalance } from "./credits-balance";
import { Field, FormMessage, SecondaryButton, SubmitButton } from "./fields";
import { useSubmit } from "./use-submit";

interface AccountPageProps {
  name: string;
  email: string;
  planName: string;
  balance: Balance;
  shortStoryCost: number;
  childProfiles: ChildProfile[];
  childProfileCap: number;
  childProfileActions: ChildProfileActions;
}

function ChangeEmailForm({ email }: { email: string }) {
  const text = useMessages().auth.account;
  const [requested, setRequested] = useState("");
  const { busy, error, onSubmit } = useSubmit(
    ({ newEmail }) => authClient.changeEmail({ newEmail: newEmail ?? "", callbackURL: "/account" }),
    ({ newEmail }) => setRequested(newEmail ?? ""),
  );
  return (
    <section aria-labelledby="change-email-title" className="space-y-4">
      <h2 id="change-email-title" className="text-[22px] font-medium tracking-[-0.02em]">
        {text.changeEmail}
      </h2>
      {requested ? (
        <FormMessage tone="info">{format(text.sent, { email, newEmail: requested })}</FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label={text.newEmail} name="newEmail" type="email" autoComplete="email" />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>{text.submit}</SubmitButton>
        </form>
      )}
    </section>
  );
}

export function AccountPage({
  name,
  email,
  planName,
  balance,
  shortStoryCost,
  childProfiles,
  childProfileCap,
  childProfileActions,
}: AccountPageProps) {
  const text = useMessages().auth.account;
  const [signingOut, setSigningOut] = useState(false);
  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    window.location.assign("/sign-in?notice=signed-out");
  };
  return (
    <AuthShell
      title={text.title}
      accent={`${name}.`}
      lead={format(text.signedInAs, { email })}
      showcase={false}
    >
      <div className="space-y-10">
        <CreditsBalance balance={balance} planName={planName} shortStoryCost={shortStoryCost} />
        <ChildProfiles
          profiles={childProfiles}
          cap={childProfileCap}
          planName={planName}
          actions={childProfileActions}
        />
        <ChangeEmailForm email={email} />
        <SecondaryButton onClick={signOut} busy={signingOut}>
          {text.signOut}
        </SecondaryButton>
      </div>
    </AuthShell>
  );
}
