"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { LanguageSwitch, useMessages } from "../../i18n/client";
import { authClient } from "../../identity/client";
import { EASE, useReducedMotion } from "../../motion-kit/index";
import { cx, HeaderBackdrop, Logo, useScrolled } from "../../ui/index";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const LINK = cx(
  "inline-flex h-11 items-center rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-[color,background-color] duration-300",
  FOCUS,
);

/** The header of signed-in pages: the app's places (Admin for Admins), language and Sign out. */
export function AccountNav({ admin = false }: { admin?: boolean }) {
  const { common, auth, stories, library } = useMessages();
  const path = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const scrolled = useScrolled();
  const links = [
    { href: "/stories", label: stories.title },
    { href: "/library", label: library.nav },
    { href: "/account", label: auth.account.metaTitle },
    ...(admin ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  const active = links.findIndex((link) => path === link.href || path.startsWith(`${link.href}/`));
  // The underline marks the current page and slides to whichever link is hovered.
  const underlined = hovered ?? (active === -1 ? null : active);
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [bar, setBar] = useState<{ x: number; width: number } | null>(null);
  // Measure the underlined link so the bar moves by position and width only; its height never changes.
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const link = underlined === null ? null : linkRefs.current[underlined];
      // 16px matches the links' px-4, so the bar spans the label only.
      setBar(link ? { x: link.offsetLeft + 16, width: link.offsetWidth - 32 } : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [underlined]);
  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    window.location.assign("/sign-in?notice=signed-out");
  };
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <HeaderBackdrop scrolled={scrolled} />
      <div className="relative z-10 mx-auto flex h-[84px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <div className="flex min-w-0 items-center">
          <a
            href="/"
            aria-label={common.home}
            className="group flex h-12 shrink-0 items-center rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <Logo className="text-[19px] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[2px] rtl:group-hover:-translate-x-[2px]" />
          </a>
          <nav
            ref={navRef}
            className="relative ms-[clamp(24px,9vw,140px)] hidden items-center gap-1 sm:flex"
            onMouseLeave={() => setHovered(null)}
          >
            {links.map((link, index) => {
              const current = index === active;
              return (
                <a
                  key={link.href}
                  ref={(node) => {
                    linkRefs.current[index] = node;
                  }}
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  onMouseEnter={() => setHovered(index)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                  className={cx(
                    "relative flex h-10 items-center rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    index === underlined ? "text-foreground" : "text-foreground/60",
                  )}
                >
                  {link.label}
                </a>
              );
            })}
            <motion.span
              aria-hidden
              initial={false}
              animate={bar ? { x: bar.x, width: bar.width, opacity: 1 } : { opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
              className="pointer-events-none absolute bottom-1 left-0 h-[2px] rounded-full bg-foreground"
            />
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <LanguageSwitch collapsed />
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-busy={signingOut}
            className={cx(
              LINK,
              "bg-forest text-[#f8f4ec] hover:bg-forest/85 disabled:opacity-60 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
            )}
          >
            {auth.account.signOut}
          </button>
        </div>
      </div>
    </header>
  );
}
