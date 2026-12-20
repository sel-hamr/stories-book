"use client";

import { useMessages } from "../../i18n/client";
import { AuthShell, TextLink } from "./auth-shell";

export function VerifyEmailPage({ email }: { email?: string }) {
  const text = useMessages().auth.verify;
  return (
    <AuthShell
      title={text.title}
      accent={text.accent}
      lead={
        <>
          {text.sentTo}{" "}
          <strong className="text-foreground">{email ? <bdi>{email}</bdi> : text.yourEmail}</strong>
          . {text.leadEnd}
        </>
      }
      footer={
        <>
          {text.noEmail} <TextLink href="/sign-in">{text.signIn}</TextLink> {text.newLink}
        </>
      }
    >
      <div
        aria-hidden
        className="grid h-28 place-items-center rounded-3xl bg-sun/40 dark:bg-sun/15"
      >
        <svg
          viewBox="0 0 48 48"
          className="h-14 w-14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="6" y="11" width="36" height="26" rx="5" />
          <path d="M7 14l17 12 17-12" />
        </svg>
      </div>
    </AuthShell>
  );
}
