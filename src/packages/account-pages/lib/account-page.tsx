"use client";

import { useState } from "react";
import type { Balance } from "../../billing/index";
import type { ChildProfile } from "../../children/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { authClient } from "../../identity/client";
import { AccountFrame } from "./account-frame";
import { type ChildProfileActions, ChildProfiles } from "./child-profiles";
import { CreditsBalance } from "./credits-balance";
import { Field, FormMessage, SubmitButton } from "./fields";
import { type PlanActions, PlanSection, type PlanSummary } from "./plan-section";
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
  plan: PlanSummary;
  planActions: PlanActions;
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
  plan,
  planActions,
}: AccountPageProps) {
  const { auth, stories } = useMessages();
  const text = auth.account;
  const [signingOut, setSigningOut] = useState(false);
  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    window.location.assign("/sign-in?notice=signed-out");
  };
  return (
    <AccountFrame
      title={`${text.title} ${name}.`}
      lead={format(text.signedInAs, { email })}
      aside={
        <div className="flex gap-3">
          <a
            href="/stories"
            className="inline-flex h-10 items-center rounded-full bg-forest px-5 text-sm font-semibold text-[#f8f4ec] transition-colors duration-300 hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {stories.title}
          </a>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-busy={signingOut}
            className="h-10 rounded-full border border-foreground/15 px-5 text-sm font-semibold transition-colors duration-300 hover:bg-muted disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {text.signOut}
          </button>
        </div>
      }
    >
      <CreditsBalance balance={balance} planName={planName} shortStoryCost={shortStoryCost} />
      <PlanSection summary={plan} actions={planActions} />
      <ChildProfiles
        profiles={childProfiles}
        cap={childProfileCap}
        planName={planName}
        actions={childProfileActions}
      />
      <div className="max-w-[480px]">
        <ChangeEmailForm email={email} />
      </div>
    </AccountFrame>
  );
}
