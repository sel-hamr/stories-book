"use client";

import { useState } from "react";
import { authClient } from "../../identity/client";
import { BUTTON, CARD, H2, INPUT, LABEL } from "./styles";

type Step =
  { kind: "start" } | { kind: "scan"; uri: string; secret: string; backupCodes: string[] };

/**
 * Turns TOTP on for the signed-in Admin: shows the secret to add to an authenticator app and the
 * backup codes, then confirms with a first code. That session then counts as verified.
 */
export function TwoFactorSetup({ hasPassword }: { hasPassword: boolean }) {
  const [step, setStep] = useState<Step>({ kind: "start" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(formData: FormData) {
    setBusy(true);
    setError("");
    const password = String(formData.get("password") ?? "");
    const result = await authClient.twoFactor.enable(hasPassword ? { password } : {});
    setBusy(false);
    if (result.error || !result.data || !("totpURI" in result.data) || !result.data.totpURI) {
      setError(result.error?.message ?? "Could not start 2FA setup.");
      return;
    }
    const uri = result.data.totpURI;
    const secret = new URL(uri).searchParams.get("secret") ?? "";
    setStep({ kind: "scan", uri, secret, backupCodes: result.data.backupCodes ?? [] });
  }

  async function confirm(formData: FormData) {
    setBusy(true);
    setError("");
    const code = String(formData.get("code") ?? "").replace(/\s/g, "");
    const result = await authClient.twoFactor.verifyTotp({ code });
    setBusy(false);
    if (result.error) {
      setError("That code is not right. Check the app's clock and try again.");
      return;
    }
    window.location.assign("/admin");
  }

  if (step.kind === "start") {
    return (
      <section className={CARD}>
        <h2 className={H2}>Turn on two-factor authentication</h2>
        <p className="mt-2 text-[14px] text-muted-foreground">
          The admin panel needs an authenticator app (Google Authenticator, 1Password, Authy…).
        </p>
        <form action={start} className="mt-5 max-w-sm space-y-3">
          {hasPassword && (
            <label className="block space-y-1">
              <span className={LABEL}>Your password</span>
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className={INPUT}
              />
            </label>
          )}
          <button type="submit" disabled={busy} className={BUTTON}>
            Set up 2FA
          </button>
          {error && <p className="text-[13px] text-coral">{error}</p>}
        </form>
      </section>
    );
  }
  return (
    <section className={CARD}>
      <h2 className={H2}>Add Stories Book to your app</h2>
      <p className="mt-2 text-[14px] text-muted-foreground">
        Add an account in your authenticator app with this key (time-based, 6 digits), or open the
        link on your phone.
      </p>
      <p className="mt-4 font-mono text-[15px] break-all select-all" dir="ltr">
        {step.secret}
      </p>
      <a href={step.uri} className="mt-1 inline-block text-[13px] underline">
        Open in authenticator app
      </a>
      <h3 className="mt-6 text-[15px] font-medium">Backup codes</h3>
      <p className="text-[13px] text-muted-foreground">
        Keep them somewhere safe. Each works once.
      </p>
      <ul className="mt-2 grid max-w-md grid-cols-2 gap-1 font-mono text-[14px]" dir="ltr">
        {step.backupCodes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <form action={confirm} className="mt-6 max-w-sm space-y-3">
        <label className="block space-y-1">
          <span className={LABEL}>Code from the app</span>
          <input
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            className={INPUT}
          />
        </label>
        <button type="submit" disabled={busy} className={BUTTON}>
          Confirm and open the panel
        </button>
        {error && <p className="text-[13px] text-coral">{error}</p>}
      </form>
    </section>
  );
}

/** For a session opened before 2FA was on (another tab, a Google sign-in): confirm a code. */
export function TwoFactorVerify() {
  const [error, setError] = useState("");
  async function verify(formData: FormData) {
    const code = String(formData.get("code") ?? "").replace(/\s/g, "");
    const result = await authClient.twoFactor.verifyTotp({ code });
    if (result.error) setError("That code is not right.");
    else window.location.assign("/admin");
  }
  return (
    <section className={CARD}>
      <h2 className={H2}>Confirm it's you</h2>
      <p className="mt-2 text-[14px] text-muted-foreground">
        Enter the code from your authenticator app to open the admin panel.
      </p>
      <form action={verify} className="mt-5 max-w-sm space-y-3">
        <input
          name="code"
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Code"
          className={INPUT}
        />
        <button type="submit" className={BUTTON}>
          Verify
        </button>
        {error && <p className="text-[13px] text-coral">{error}</p>}
      </form>
    </section>
  );
}
