"use client";

import type { ReactNode } from "react";
import { ColorModeSwitch } from "../../color-mode/index";
import { Reveal } from "../../motion-kit/index";
import { CONTAINER } from "../../ui/index";
import { AccountNav } from "./account-nav";

interface AccountFrameProps {
  title: string;
  lead: ReactNode;
  /** Shown at the end of the title row, e.g. New Story. */
  aside?: ReactNode;
  /** Show the Admin link in the header. */
  admin?: boolean;
  children: ReactNode;
}

/** The frame of signed-in pages: same header as the Account pages, content across the full width. */
export function AccountFrame({ title, lead, aside, admin, children }: AccountFrameProps) {
  return (
    <div className="flex min-h-svh flex-col pb-16">
      <AccountNav admin={admin} />
      <main id="main-content" className={`${CONTAINER} flex-1 pt-[124px] lg:pt-[148px]`}>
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
