"use client";

import { useState } from "react";
import { authClient, authErrorMessage } from "../../identity/client";
import { AuthShell, TextLink } from "./auth-shell";
import { Divider, Field, FormMessage, GoogleMark, SecondaryButton, SubmitButton } from "./fields";
import { useSubmit } from "./use-submit";

const NOTICES: Record<string, string> = {
  "password-reset": "Your password is changed. Sign in with the new one.",
  "signed-out": "You are signed out.",
};

export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onClick = async () => {
    setBusy(true);
    const result = await authClient.signIn.social({ provider: "google", callbackURL: "/account" });
    if (result.error) {
      setError(authErrorMessage(result.error));
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <SecondaryButton onClick={onClick} busy={busy}>
        <GoogleMark />
        Continue with Google
      </SecondaryButton>
      <FormMessage tone="error">{error}</FormMessage>
    </div>
  );
}

interface SignInPageProps {
  google: boolean;
  /** `?error=` from an expired or invalid email link. */
  linkError?: string;
  notice?: string;
}

export function SignInPage({ google, linkError, notice }: SignInPageProps) {
  const { busy, error, onSubmit } = useSubmit(
    ({ email, password }) =>
      authClient.signIn.email({
        email: email ?? "",
        password: password ?? "",
        callbackURL: "/account",
      }),
    () => window.location.assign("/account"),
  );
  return (
    <AuthShell
      title="Welcome"
      accent="back."
      lead="Sign in to read your Stories and start the next one."
      footer={
        <>
          New to Stories Book? <TextLink href="/sign-up">Create an Account</TextLink>
        </>
      }
    >
      <div className="space-y-5">
        <FormMessage tone="info">{notice && NOTICES[notice]}</FormMessage>
        <FormMessage tone="error">{linkError && authErrorMessage({ code: linkError })}</FormMessage>
        {google && (
          <>
            <GoogleButton />
            <Divider />
          </>
        )}
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>Sign in</SubmitButton>
        </form>
        <p className="text-center text-[14px]">
          <TextLink href="/forgot-password">Forgot your password?</TextLink>
        </p>
      </div>
    </AuthShell>
  );
}
