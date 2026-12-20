"use client";

import { authClient } from "../../identity/client";
import { AuthShell, TextLink } from "./auth-shell";
import { Divider, Field, FormMessage, SubmitButton } from "./fields";
import { GoogleButton } from "./sign-in-page";
import { useSubmit } from "./use-submit";

export function SignUpPage({ google }: { google: boolean }) {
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
      title="Create your"
      accent="Account."
      lead="One Account for the whole family. Your children never need one."
      footer={
        <>
          Already have an Account? <TextLink href="/sign-in">Sign in</TextLink>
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
        <Field label="Your name" name="name" autoComplete="name" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters."
        />
        <FormMessage tone="error">{error}</FormMessage>
        <SubmitButton busy={busy}>Create my Account</SubmitButton>
      </form>
    </AuthShell>
  );
}
