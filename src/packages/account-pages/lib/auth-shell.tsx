"use client";

import type { ReactNode } from "react";
import { ColorModeSwitch } from "../../color-mode/index";
import { LanguageSwitch, useMessages } from "../../i18n/client";
import { Reveal } from "../../motion-kit/index";
import { cx, Logo, NotchCard } from "../../ui/index";

interface AuthShellProps {
  title: string;
  /** The emphasised end of the title, set in the gold gradient. */
  accent?: string;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** The frame of every Account page: the logo home link and one card in the middle of the page. */
export function AuthShell({ title, accent, lead, children, footer }: AuthShellProps) {
  const { common } = useMessages();
  return (
    <div className="flex min-h-svh flex-col px-4 pb-16 sm:px-6">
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
      <main id="main-content" className="flex flex-1 items-start justify-center pt-[6vh]">
        <Reveal y={20} blur={8} amount={0} className="w-full max-w-[460px]">
          <NotchCard
            radius={32}
            className="bg-glass p-7 shadow-[0_30px_80px_-50px_rgb(20_52_42/0.45)] backdrop-blur-xl sm:p-10"
          >
            <h1 className="font-display text-[clamp(34px,6vw,46px)] leading-[1.02] font-medium tracking-[-0.035em] text-balance">
              {title}
              {accent && <span className="text-gold"> {accent}</span>}
            </h1>
            {lead && (
              <p className="mt-4 text-[15px] leading-[1.6] text-pretty text-muted-foreground">
                {lead}
              </p>
            )}
            <div className="mt-8">{children}</div>
          </NotchCard>
          {footer && <p className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</p>}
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
