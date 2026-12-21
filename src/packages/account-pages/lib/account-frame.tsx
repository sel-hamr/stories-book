"use client";

import type { ReactNode } from "react";
import { ColorModeSwitch } from "../../color-mode/index";
import { LanguageSwitch, useMessages } from "../../i18n/client";
import { Reveal } from "../../motion-kit/index";
import { Logo } from "../../ui/index";

const EDGES = "mx-auto w-full max-w-[1440px] sm:px-4";

interface AccountFrameProps {
  title: string;
  lead: ReactNode;
  /** Shown at the end of the title row, e.g. Sign out. */
  aside?: ReactNode;
  children: ReactNode;
}

/** The frame of signed-in pages: same header as the Account pages, content across the full width. */
export function AccountFrame({ title, lead, aside, children }: AccountFrameProps) {
  const { common } = useMessages();
  return (
    <div className="flex min-h-svh flex-col px-4 pb-16 sm:px-6">
      <header className={`${EDGES} flex h-[84px] items-center justify-between`}>
        <a
          href="/"
          aria-label={common.home}
          className="group flex h-12 items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Logo className="text-[19px] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[2px] rtl:group-hover:-translate-x-[2px]" />
        </a>
        <LanguageSwitch />
      </header>
      <main id="main-content" className={`${EDGES} flex-1 pt-10 lg:pt-16`}>
        <Reveal y={20} blur={8} amount={0}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-[clamp(36px,4.4vw,56px)] leading-[1.02] font-medium tracking-[-0.035em] text-balance">
                {title}
              </h1>
              <p className="mt-3 text-base text-pretty text-muted-foreground">{lead}</p>
            </div>
            {aside}
          </div>
          <div className="mt-12 space-y-16">{children}</div>
        </Reveal>
      </main>
      <ColorModeSwitch />
    </div>
  );
}
