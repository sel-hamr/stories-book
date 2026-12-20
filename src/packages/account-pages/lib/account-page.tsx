"use client";

import { useState } from "react";
import { authClient } from "../../identity/client";
import { AuthShell } from "./auth-shell";
import { Field, FormMessage, SecondaryButton, SubmitButton } from "./fields";
import { useSubmit } from "./use-submit";

interface AccountPageProps {
  name: string;
  email: string;
}

function ChangeEmailForm({ email }: { email: string }) {
  const [requested, setRequested] = useState("");
  const { busy, error, onSubmit } = useSubmit(
    ({ newEmail }) => authClient.changeEmail({ newEmail: newEmail ?? "", callbackURL: "/account" }),
    ({ newEmail }) => setRequested(newEmail ?? ""),
  );
  return (
    <section aria-labelledby="change-email-title" className="space-y-4">
      <h2 id="change-email-title" className="text-[22px] font-medium tracking-[-0.02em]">
        Change email
      </h2>
      {requested ? (
        <FormMessage tone="info">
          We sent a link to {email}. Approve the change there, then confirm from {requested}.
        </FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="New email" name="newEmail" type="email" autoComplete="email" />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>Change my email</SubmitButton>
        </form>
      )}
    </section>
  );
}

export function AccountPage({ name, email }: AccountPageProps) {
  const [signingOut, setSigningOut] = useState(false);
  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    window.location.assign("/sign-in?notice=signed-out");
  };
  return (
    <AuthShell title="Hello," accent={`${name}.`} lead={<>Signed in as {email}.</>}>
      <div className="space-y-10">
        <ChangeEmailForm email={email} />
        <SecondaryButton onClick={signOut} busy={signingOut}>
          Sign out
        </SecondaryButton>
      </div>
    </AuthShell>
  );
}
