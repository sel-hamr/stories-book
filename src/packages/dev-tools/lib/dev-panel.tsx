"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMessages } from "../../i18n/client";
import type { TestAccount } from "../../identity/dev-login";
import { useReducedMotion } from "../../motion-kit/index";
import { cx } from "../../ui/index";
import { ReportDrawer, type ReportIssue } from "./report-drawer";
import { Toast } from "./toast";

const EASE = [0.22, 1, 0.36, 1] as const;
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
interface DevPanelProps {
  accounts: TestAccount[];
  /** The signed-in Account, if any. */
  current?: { name: string; email: string };
  report: ReportIssue;
}

/** Development-only panel on every page: switch test Account, or report an issue to GitHub. */
export function DevPanel({ accounts, current, report }: DevPanelProps) {
  const { devPanel: text, auth } = useMessages();
  const roles = auth.devLogin.roles;
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState("");
  const [filed, setFiled] = useState("");
  const hideToast = useCallback(() => setFiled(""), []);
  const root = useRef<HTMLDivElement>(null);
  const role = accounts.find((account) => account.email === current?.email)?.role;
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const signInAs = async (email: string) => {
    setBusy(email);
    const response = await fetch("/api/auth/dev-login/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (response?.ok) window.location.reload();
    else setBusy("");
  };
  return (
    <div ref={root} dir="ltr" className="fixed start-4 bottom-4 z-40 sm:start-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(6px)" }}
            transition={{ duration: 0.35, ease: EASE }}
            className="absolute start-0 bottom-full mb-2 w-[min(300px,calc(100vw-32px))] rounded-[28px] border border-foreground/10 bg-background p-2 text-foreground shadow-[0_24px_60px_-28px_rgb(20_52_42/0.45)]"
          >
            <p className="px-3 pt-2 pb-2 text-[12px] font-medium text-muted-foreground">
              {text.title} · {accounts.length}
            </p>
            <div className="rounded-[20px] bg-muted p-4">
              <p className="text-[12px] text-muted-foreground">{text.current}</p>
              <p className="mt-1 flex items-center justify-between gap-2">
                <span className="truncate text-[15px] font-medium">
                  {current?.name ?? text.signedOut}
                </span>
                {role && (
                  <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-[11px] font-medium">
                    {roles[role]}
                  </span>
                )}
              </p>
            </div>
            <p className="px-3 pt-3 pb-1 text-[12px] text-muted-foreground">{text.switch}</p>
            <ul>
              {accounts.map((account) => {
                const active = account.email === current?.email;
                return (
                  <li key={account.email}>
                    <button
                      type="button"
                      disabled={busy !== "" || active}
                      aria-current={active || undefined}
                      onClick={() => signInAs(account.email)}
                      className={cx(
                        "flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-start text-[14px] transition-colors duration-300 disabled:cursor-default",
                        active ? "text-muted-foreground" : "hover:bg-foreground/[0.06]",
                        FOCUS,
                      )}
                    >
                      {busy === account.email ? text.switching : account.name}
                      <span className="text-[12px] text-muted-foreground">
                        {roles[account.role]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-1 border-t border-foreground/10 pt-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setReporting(true);
                }}
                className={cx(
                  "flex h-11 w-full items-center justify-between rounded-full bg-forest px-5 text-[14px] font-medium text-[#f8f4ec] transition-colors duration-300 hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
                  FOCUS,
                )}
              >
                {text.reportIssue}
                <span aria-hidden className="text-[18px] leading-none">
                  +
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx(
          "flex h-11 items-center gap-2 rounded-full bg-glass px-4 text-[14px] font-semibold text-foreground backdrop-blur-xl transition-[scale,background-color] duration-300 hover:bg-foreground/10 active:scale-95",
          FOCUS,
        )}
      >
        {text.title}
        <span aria-hidden className={cx("transition-transform duration-300", open && "rotate-180")}>
          ⌃
        </span>
      </button>
      <ReportDrawer
        open={reporting}
        onClose={() => setReporting(false)}
        account={current?.email}
        report={report}
        onFiled={setFiled}
      />
      <Toast
        message={
          filed
            ? { text: text.report.filed, href: filed, linkLabel: `#${filed.split("/").pop()}` }
            : null
        }
        onDone={hideToast}
      />
    </div>
  );
}
