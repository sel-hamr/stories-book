"use client";

import { useRef, useState } from "react";
import { useMessages } from "../../i18n/client";
import { authClient } from "../../identity/client";
import type { TestAccount } from "../../identity/dev-login";
import { useAuthErrorMessage } from "./auth-error";
import { AuthShell, TextLink } from "./auth-shell";
import { DevLoginBox } from "./dev-login-box";
import { Divider, Field, FormMessage, GoogleMark, SecondaryButton, SubmitButton } from "./fields";
import { TwoFactorForm } from "./two-factor-form";
import { useSubmit } from "./use-submit";

export function GoogleButton() {
  const { auth } = useMessages();
  const authErrorMessage = useAuthErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onClick = async () => {
    setBusy(true);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/account",
      // Google errors come back here as `?error=<code>` instead of Better Auth's own error page.
      errorCallbackURL: "/sign-in",
    });
    if (result.error) {
      setError(authErrorMessage(result.error));
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <SecondaryButton onClick={onClick} busy={busy}>
        <GoogleMark />
        {auth.google}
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
  /** Seeded test Accounts for the Test accounts box; absent when dev login is off. */
  testAccounts?: TestAccount[];
}

export function SignInPage({ google, linkError, notice, testAccounts }: SignInPageProps) {
  const { auth } = useMessages();
  const text = auth.signIn;
  const authErrorMessage = useAuthErrorMessage();
  const notices: Record<string, string> = {
    "password-reset": text.passwordReset,
    "signed-out": text.signedOut,
  };
  // With 2FA on, the password opens no session yet: the code (or a backup code) does.
  const [secondFactor, setSecondFactorState] = useState(false);
  const secondFactorRef = useRef(false);
  const setSecondFactor = (on: boolean) => {
    secondFactorRef.current = on;
    setSecondFactorState(on);
  };
  const { busy, error, onSubmit } = useSubmit(
    async ({ email, password }) => {
      const result = await authClient.signIn.email({
        email: email ?? "",
        password: password ?? "",
        callbackURL: "/account",
      });
      const data = result.data as { twoFactorRedirect?: boolean } | null;
      if (data?.twoFactorRedirect) setSecondFactor(true);
      return result;
    },
    () => {
      if (!secondFactorRef.current) window.location.assign("/account");
    },
  );
  return (
    <AuthShell
      title={text.title}
      accent={text.accent}
      lead={text.lead}
      footer={
        <>
          {text.newHere} <TextLink href="/sign-up">{text.createAccount}</TextLink>
        </>
      }
    >
      <div className="space-y-5">
        {testAccounts && <DevLoginBox accounts={testAccounts} />}
        <FormMessage tone="info">{notice && notices[notice]}</FormMessage>
        <FormMessage tone="error">{linkError && authErrorMessage({ code: linkError })}</FormMessage>
        {google && (
          <>
            <GoogleButton />
            <Divider />
          </>
        )}
        {secondFactor ? (
          <TwoFactorForm onVerified={() => window.location.assign("/account")} />
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <Field label={auth.email} name="email" type="email" autoComplete="email" />
            <Field
              label={auth.password}
              name="password"
              type="password"
              autoComplete="current-password"
            />
            <FormMessage tone="error">{error}</FormMessage>
            <SubmitButton busy={busy}>{text.submit}</SubmitButton>
          </form>
        )}
        <p className="text-center text-[14px]">
          <TextLink href="/forgot-password">{text.forgot}</TextLink>
        </p>
      </div>
    </AuthShell>
  );
}
