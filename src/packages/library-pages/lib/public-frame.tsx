"use client";

import type { ReactNode } from "react";
import { AccountFrame } from "../../account-pages/shell";
import { ColorModeSwitch } from "../../color-mode/index";
import { LanguageSwitch, useMessages } from "../../i18n/client";
import { CONTAINER, cx, Logo } from "../../ui/index";
import { FOCUS, GHOST_SMALL } from "./styles";

/**
 * The library's frame: the signed-in header for a Parent, else a light public header with Sign in.
 * The library is open without an Account.
 */
export function PublicFrame({
  signedIn,
  admin,
  title,
  lead,
  aside,
  children,
}: {
  signedIn: boolean;
  admin?: boolean;
  title: string;
  lead: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { common, auth } = useMessages();
  if (signedIn) {
    return (
      <AccountFrame title={title} lead={lead} aside={aside} admin={admin}>
        {children}
      </AccountFrame>
    );
  }
  return (
    <div className="flex min-h-svh flex-col pb-16">
      <header className={cx(CONTAINER, "flex h-[84px] items-center justify-between gap-4")}>
        <a href="/" aria-label={common.home} className={cx("rounded-full", FOCUS)}>
          <Logo className="text-[19px]" />
        </a>
        <div className="flex items-center gap-1.5">
          <LanguageSwitch collapsed />
          <a href="/sign-in" className={GHOST_SMALL}>
            {auth.signIn.metaTitle}
          </a>
        </div>
      </header>
      <main id="main-content" className={cx(CONTAINER, "flex-1 pt-10 lg:pt-16")}>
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
      </main>
      <ColorModeSwitch />
    </div>
  );
}
