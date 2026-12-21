"use client";

import type { ReactNode } from "react";
import { ColorModeSwitch } from "../../color-mode/index";
import { LanguageSwitch, useMessages } from "../../i18n/client";
import { Reveal } from "../../motion-kit/index";
import { cx, Logo } from "../../ui/index";
import { AuthShowcase } from "./auth-showcase";

interface AuthShellProps {
  title: string;
  /** The emphasised end of the title, set in the gold gradient. */
  accent?: string;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** The photos beside the form. Off for pages with real content, like the Account page. */
  showcase?: boolean;
}

/** The frame of every Account page: photos of children reading beside the form. */
export function AuthShell({
  title,
  accent,
  lead,
  children,
  footer,
  showcase = true,
}: AuthShellProps) {
  const { common } = useMessages();
  return (
    <div className="flex min-h-svh flex-col px-4 pb-6 sm:px-6">
      <header className="mx-auto flex h-[84px] w-full max-w-[1440px] items-center justify-between sm:px-4">
        <a
          href="/"
          aria-label={common.home}
          className="group flex h-12 items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Logo className="text-[19px] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[2px] rtl:group-hover:-translate-x-[2px]" />
        </a>
        <LanguageSwitch />
      </header>
      <main
        id="main-content"
        className={cx(
          "mx-auto grid w-full max-w-[1440px] flex-1 items-stretch gap-10 pt-2 sm:px-4",
          showcase && "lg:grid-cols-[1.1fr_1fr] lg:gap-16 xl:gap-24",
        )}
      >
        {showcase && (
          <Reveal y={20} blur={8} amount={0} className="hidden lg:block">
            <AuthShowcase />
          </Reveal>
        )}
        <Reveal
          y={20}
          blur={8}
          amount={0}
          className={cx(
            "mx-auto flex w-full flex-col py-8 lg:py-12",
            showcase ? "max-w-[440px] justify-center" : "max-w-[640px]",
          )}
        >
          <h1 className="font-display text-[clamp(36px,4.4vw,56px)] leading-[1.02] font-medium tracking-[-0.035em] text-balance">
            {title}
            {accent && <> {accent}</>}
          </h1>
          {lead && (
            <p className="mt-4 text-[16px] leading-[1.6] text-pretty text-muted-foreground">
              {lead}
            </p>
          )}
          <div className="mt-9">{children}</div>
          {footer && <p className="mt-8 text-[14px] text-muted-foreground">{footer}</p>}
        </Reveal>
      </main>
      <ColorModeSwitch />
    </div>
  );
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/** Inline text link inside Account pages. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className={cx(
        "rounded font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground",
        FOCUS,
      )}
    >
      {children}
    </a>
  );
}
