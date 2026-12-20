"use client";

import { useMessages } from "../../i18n/client";
import { authClient } from "../../identity/client";
import { AuthShell, TextLink } from "./auth-shell";
import { Divider, Field, FormMessage, SubmitButton } from "./fields";
import { GoogleButton } from "./sign-in-page";
import { useSubmit } from "./use-submit";

export function SignUpPage({ google }: { google: boolean }) {
  const { auth } = useMessages();
  const text = auth.signUp;
  const { busy, error, onSubmit } = useSubmit(
    ({ name, email, password }) =>
      authClient.signUp.email({
        name: name ?? "",
        email: email ?? "",
        password: password ?? "",
        callbackURL: "/account",
      }),
    ({ email }) => window.location.assign(`/verify-email?email=${encodeURIComponent(email ?? "")}`),
  );
  return (
    <AuthShell
      title={text.title}
      accent={text.accent}
      lead={text.lead}
      footer={
        <>
          {text.haveAccount} <TextLink href="/sign-in">{text.signIn}</TextLink>
        </>
      }
    >
      {google && (
        <>
          <GoogleButton />
          <Divider />
        </>
      )}
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label={text.name} name="name" autoComplete="name" />
        <Field label={auth.email} name="email" type="email" autoComplete="email" />
        <Field
          label={auth.password}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint={auth.passwordHint}
        />
        <FormMessage tone="error">{error}</FormMessage>
        <SubmitButton busy={busy}>{text.submit}</SubmitButton>
      </form>
    </AuthShell>
  );
}
