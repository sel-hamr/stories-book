"use client";

import { useState } from "react";
import { authClient, authErrorMessage } from "../../identity/client";
import { AuthShell, TextLink } from "./auth-shell";
import { Field, FormMessage, SubmitButton } from "./fields";
import { useSubmit } from "./use-submit";

export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState("");
  const { busy, error, onSubmit } = useSubmit(
    ({ email }) =>
      authClient.requestPasswordReset({ email: email ?? "", redirectTo: "/reset-password" }),
    ({ email }) => setSentTo(email ?? ""),
  );
  return (
    <AuthShell
      title="Forgot your"
      accent="password?"
      lead="Tell us your Account email and we will send you a link to choose a new one."
      footer={<TextLink href="/sign-in">Back to sign in</TextLink>}
    >
      {sentTo ? (
        <FormMessage tone="info">
          If an Account uses {sentTo}, a reset link is on its way. It works for one hour.
        </FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>Send the link</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}

interface ResetPasswordPageProps {
  token?: string;
  /** `?error=` when the emailed link was invalid or expired. */
  linkError?: string;
}

export function ResetPasswordPage({ token, linkError }: ResetPasswordPageProps) {
  const { busy, error, onSubmit } = useSubmit(
    ({ password }) => authClient.resetPassword({ token: token ?? "", newPassword: password ?? "" }),
    () => window.location.assign("/sign-in?notice=password-reset"),
  );
  const usable = Boolean(token) && !linkError;
  return (
    <AuthShell
      title="Choose a new"
      accent="password."
      lead={usable ? "You will sign in with it from now on, on every device." : undefined}
      footer={<TextLink href="/sign-in">Back to sign in</TextLink>}
    >
      {usable ? (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            hint="At least 8 characters."
          />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>Save the new password</SubmitButton>
        </form>
      ) : (
        <div className="space-y-5">
          <FormMessage tone="error">
            {authErrorMessage({ code: linkError ?? "INVALID_TOKEN" })}
          </FormMessage>
          <TextLink href="/forgot-password">Send me a new link</TextLink>
        </div>
      )}
    </AuthShell>
  );
}
