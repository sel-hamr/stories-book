"use client";

import { useState } from "react";
import { useMessages } from "../../i18n/client";
import type { TestAccount } from "../../identity/dev-login";
import { cx } from "../../ui/index";
import { useAuthErrorMessage } from "./auth-error";
import { FormMessage } from "./fields";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/** Development-only box on the sign-in page: one click signs in as a seeded test Account. */
export function DevLoginBox({ accounts }: { accounts: TestAccount[] }) {
  const { auth } = useMessages();
  const text = auth.devLogin;
  const authErrorMessage = useAuthErrorMessage();
  const [busyEmail, setBusyEmail] = useState("");
  const [error, setError] = useState("");
  const signInAs = async (email: string) => {
    setBusyEmail(email);
    setError("");
    const response = await fetch("/api/auth/dev-login/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (response?.ok) {
      window.location.assign("/account");
      return;
    }
    setError(authErrorMessage({}));
    setBusyEmail("");
  };
  return (
    <section
      aria-labelledby="dev-login-title"
      className="rounded-3xl border border-dashed border-lilac/60 bg-lilac/8 p-5"
    >
      <h2 id="dev-login-title" className="text-[15px] font-semibold">
        {text.title}
      </h2>
      <p className="mt-1 text-[13px] leading-[1.5] text-muted-foreground">{text.lead}</p>
      {accounts.length > 0 && (
        <ul className="mt-4 space-y-2">
          {accounts.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                onClick={() => signInAs(account.email)}
                disabled={busyEmail !== ""}
                aria-busy={busyEmail === account.email}
                className={cx(
                  "flex w-full items-center justify-between gap-3 rounded-2xl border border-foreground/12 bg-background px-4 py-3 text-start transition-colors duration-300 hover:bg-muted disabled:opacity-60",
                  FOCUS,
                )}
              >
                <span className="text-[15px] font-medium">
                  {busyEmail === account.email ? auth.busy : account.name}
                </span>
                <span className="rounded-full bg-lilac/20 px-3 py-1 text-[12px] font-medium">
                  {text.roles[account.role]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <FormMessage tone="error">{error}</FormMessage>
      </div>
    </section>
  );
}
