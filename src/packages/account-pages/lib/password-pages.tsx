"use client";

import { useState } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { authClient } from "../../identity/client";
import { useAuthErrorMessage } from "./auth-error";
import { AuthShell, TextLink } from "./auth-shell";
import { Field, FormMessage, SubmitButton } from "./fields";
import { useSubmit } from "./use-submit";

export function ForgotPasswordPage() {
  const { auth } = useMessages();
  const text = auth.forgot;
  const [sentTo, setSentTo] = useState("");
  const { busy, error, onSubmit } = useSubmit(
    ({ email }) =>
      authClient.requestPasswordReset({ email: email ?? "", redirectTo: "/reset-password" }),
    ({ email }) => setSentTo(email ?? ""),
  );
  return (
    <AuthShell
      title={text.title}
      accent={text.accent}
      lead={text.lead}
      footer={<TextLink href="/sign-in">{auth.backToSignIn}</TextLink>}
    >
      {sentTo ? (
        <FormMessage tone="info">{format(text.sent, { email: sentTo })}</FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label={auth.email} name="email" type="email" autoComplete="email" />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>{text.submit}</SubmitButton>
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
  const { auth } = useMessages();
  const text = auth.reset;
  const authErrorMessage = useAuthErrorMessage();
  const { busy, error, onSubmit } = useSubmit(
    ({ password }) => authClient.resetPassword({ token: token ?? "", newPassword: password ?? "" }),
    () => window.location.assign("/sign-in?notice=password-reset"),
  );
  const usable = Boolean(token) && !linkError;
  return (
    <AuthShell
      title={text.title}
      accent={text.accent}
      lead={usable ? text.lead : undefined}
      footer={<TextLink href="/sign-in">{auth.backToSignIn}</TextLink>}
    >
      {usable ? (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field
            label={text.newPassword}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            hint={auth.passwordHint}
          />
          <FormMessage tone="error">{error}</FormMessage>
          <SubmitButton busy={busy}>{text.submit}</SubmitButton>
        </form>
      ) : (
        <div className="space-y-5">
          <FormMessage tone="error">
            {authErrorMessage({ code: linkError ?? "INVALID_TOKEN" })}
          </FormMessage>
          <TextLink href="/forgot-password">{text.newLink}</TextLink>
        </div>
      )}
    </AuthShell>
  );
}
