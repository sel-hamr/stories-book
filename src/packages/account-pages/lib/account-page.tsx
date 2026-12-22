"use client";

import { type ReactNode, useState } from "react";
import type { Balance } from "../../billing/index";
import type { ChildProfile } from "../../children/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { authClient } from "../../identity/client";
import { Reveal } from "../../motion-kit/index";
import { AccountFrame } from "./account-frame";
import { AccountPrivacy, type ConsentSummary, type PrivacyActions } from "./account-privacy";
import { type ChildProfileActions, ChildProfiles } from "./child-profiles";
import { CreditsBalance } from "./credits-balance";
import { Dashboard, Panel, StoryCallout } from "./dashboard";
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
  consents: ConsentSummary[];
  privacyActions: PrivacyActions;
  /** The Parent's Printed Book orders, shown under the Plan. */
  printedBooks?: ReactNode;
  /** The Account is an Admin: link to the admin panel. */
  admin?: boolean;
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
  consents,
  privacyActions,
  printedBooks,
  admin,
}: AccountPageProps) {
  const { auth, stories } = useMessages();
  const text = auth.account;
  return (
    <AccountFrame
      admin={admin}
      title={`${text.title} ${name}.`}
      lead={format(text.signedInAs, { email })}
      aside={
        <ChildProfiles
          profiles={childProfiles}
          cap={childProfileCap}
          planName={planName}
          actions={childProfileActions}
        />
      }
    >
      <Dashboard>
        <Panel span="lg:col-span-8">
          <CreditsBalance balance={balance} planName={planName} shortStoryCost={shortStoryCost} />
        </Panel>
        <Reveal delay={0.05} className="min-w-0 lg:col-span-4">
          <StoryCallout title={stories.lead} cta={stories.newStory} />
        </Reveal>
        <Panel span="lg:col-span-7" delay={0.1}>
          <PlanSection summary={plan} actions={planActions} />
        </Panel>
        <Panel span="lg:col-span-5" delay={0.15}>
          <ChangeEmailForm email={email} />
        </Panel>
        {printedBooks && (
          <Panel span="lg:col-span-12" delay={0.2}>
            {printedBooks}
          </Panel>
        )}
        <Panel span="lg:col-span-12" delay={0.2}>
          <AccountPrivacy consents={consents} actions={privacyActions} />
        </Panel>
      </Dashboard>
    </AccountFrame>
  );
}
