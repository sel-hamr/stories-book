"use client";

import { AuthShell, TextLink } from "./auth-shell";

export function VerifyEmailPage({ email }: { email?: string }) {
  return (
    <AuthShell
      title="Check your"
      accent="inbox."
      lead={
        <>
          We sent a link to <strong className="text-foreground">{email || "your email"}</strong>.
          Open it to verify your email and you are in. The link works for one hour.
        </>
      }
      footer={
        <>
          No email? Check your spam folder, or <TextLink href="/sign-in">sign in</TextLink> to get a
          new link.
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
