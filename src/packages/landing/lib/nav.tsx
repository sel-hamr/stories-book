import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { LanguageSwitch, useLocale, useMessages } from "../../i18n/client";
import { EASE, lockScroll, useIntroStarted, useReducedMotion } from "../../motion-kit/index";
import { cx, Logo } from "../../ui/index";

// Stacked backdrop blurs, each masked to a band: the page gets softer towards the top edge.
const BLUR_STEPS = [0.5, 1, 2, 4, 8, 16];
const SIGN_IN =
  "inline-flex h-12 items-center rounded-full px-5 text-[14px] font-medium whitespace-nowrap text-foreground/80 transition-[color,background-color] duration-300 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const CTA =
  "inline-flex h-12 items-center rounded-full bg-forest px-6 text-[14px] font-medium whitespace-nowrap text-[#f8f4ec] transition-[background-color,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-[0.97]";

export function Nav() {
  const { nav, common } = useMessages();
  const { rtl } = useLocale();
  const links = [
    { label: nav.howItWorks, href: "#how-it-works" },
    { label: nav.styles, href: "#styles" },
    { label: nav.pricing, href: "#pricing" },
    { label: nav.questions, href: "#faq" },
  ];
  const started = useIntroStarted();
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    lockScroll(true);
    const main = document.getElementById("main-content");
    if (main) {
      main.inert = true;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    // The inline links take over from the menu at the `lg` breakpoint.
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onDesktop = () => {
      if (desktop.matches) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onDesktop);
    return () => {
      root.style.overflow = overflow;
      lockScroll(false);
      if (main) {
        main.inert = false;
      }
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open]);
  const entrance = (delay: number) => ({
    initial: !reduced && { opacity: 0, y: -8, filter: "blur(8px)" },
    animate:
      started || reduced
        ? { opacity: 1, y: 0, filter: "blur(0px)" }
        : { opacity: 0, y: -8, filter: "blur(8px)" },
    transition: { duration: 0.9, delay: reduced ? 0 : delay, ease: EASE },
  });
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[150px]">
        {BLUR_STEPS.map((blur, index) => {
          const step = 100 / (BLUR_STEPS.length + 1);
          const filter = `blur(${scrolled ? blur : 0}px)`;
          const mask = `linear-gradient(to top, transparent ${index * step}%, black ${(index + 1) * step}%, black ${(index + 2) * step}%, transparent ${(index + 3) * step}%)`;
          return (
            <div
              key={blur}
              className="absolute inset-0 transition-[backdrop-filter,-webkit-backdrop-filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                backdropFilter: filter,
                WebkitBackdropFilter: filter,
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            />
          );
        })}
        <div
          className={cx(
            "absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--background)_78%,transparent),color-mix(in_srgb,var(--background)_46%,transparent)_42%,color-mix(in_srgb,var(--background)_12%,transparent)_74%,transparent)] transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
            scrolled ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
      <nav
        aria-label={nav.label}
        className="relative z-10 mx-auto flex h-[84px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-10"
      >
        <div className="flex items-center">
          <motion.a
            {...entrance(0.55)}
            href="#top"
            aria-label={common.home}
            className="group flex h-12 items-center rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <Logo className="text-[19px] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[2px] rtl:group-hover:-translate-x-[2px]" />
          </motion.a>
          <motion.ul
            {...entrance(0.65)}
            className="ms-[clamp(40px,9vw,140px)] hidden items-center gap-1 lg:flex"
            onMouseLeave={() => setHovered(null)}
          >
            {links.map((link, index) => {
              const dimmed = hovered !== null && hovered !== index;
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onMouseEnter={() => setHovered(index)}
                    onFocus={() => setHovered(index)}
                    onBlur={() => setHovered(null)}
                    className={cx(
                      "relative flex h-10 items-center rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-[filter,opacity,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      dimmed ? "text-foreground/40 blur-[1.5px]" : "text-foreground/80",
                      hovered === index && "text-foreground",
                    )}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </motion.ul>
        </div>
        <div className="flex items-center gap-2">
          <motion.div {...entrance(0.72)} className="hidden sm:block">
            <LanguageSwitch />
          </motion.div>
          <motion.div {...entrance(0.74)} className="hidden sm:block">
            <a href="/sign-in" className={SIGN_IN}>
              {nav.signIn}
            </a>
          </motion.div>
          <motion.div {...entrance(0.75)} className="hidden sm:block">
            <a href="/sign-up" className={CTA}>
              {nav.createStory}
            </a>
          </motion.div>
          <motion.div {...entrance(0.7)} className="lg:hidden">
            <button
              ref={menuButton}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? nav.closeMenu : nav.openMenu}
              onClick={() => setOpen((value) => !value)}
              className="relative grid size-12 place-items-center rounded-full bg-forest text-[#f8f4ec] transition-[background-color,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-[0.95]"
            >
              <span aria-hidden className="relative block h-3 w-[18px]">
                <span
                  className={cx(
                    "absolute inset-x-0 h-[1.5px] rounded-full bg-current transition-transform duration-300",
                    open ? "top-[5px] rotate-45" : "top-0.5",
                  )}
                />
                <span
                  className={cx(
                    "absolute inset-x-0 h-[1.5px] rounded-full bg-current transition-transform duration-300",
                    open ? "top-[5px] -rotate-45" : "top-2",
                  )}
                />
              </span>
            </button>
          </motion.div>
        </div>
      </nav>
      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
            className="fixed inset-0 z-0 flex flex-col bg-background/80 px-5 pt-[120px] pb-8 sm:px-8 lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {links.map((link, index) => (
                <motion.li
                  key={link.href}
                  initial={{ opacity: 0, x: rtl ? 24 : -24, filter: "blur(10px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: reduced ? 0 : 0.7,
                    delay: reduced ? 0 : 0.08 + 0.06 * index,
                    ease: EASE,
                  }}
                >
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-3xl py-2 font-display text-[44px] leading-tight font-medium tracking-[-0.035em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {link.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <a href="/sign-up" className={cx(CTA, "h-14 px-7 text-[15px]")}>
                  {nav.createStory}
                </a>
                <a href="/sign-in" className={cx(SIGN_IN, "h-14 px-6 text-[15px]")}>
                  {nav.signIn}
                </a>
              </div>
              <LanguageSwitch />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
