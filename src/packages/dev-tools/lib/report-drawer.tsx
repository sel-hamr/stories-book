"use client";

import { useState, useTransition } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { cx, Drawer } from "../../ui/index";
import type { IssueReport } from "./issue";

/** Files the report as a GitHub issue; answers its URL or why it failed. */
export type ReportIssue = (
  report: IssueReport,
) => Promise<{ url: string } | { error: "title" | "details" | "github"; message?: string }>;

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const INPUT = cx(
  "mt-2 block w-full rounded-2xl border border-foreground/15 bg-background px-4 text-[15px] transition-[border-color,box-shadow] duration-300 outline-none focus:border-ring focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)]",
);

function context(account: string | undefined, locale: string): IssueReport["context"] {
  const dark = document.documentElement.classList.contains("dark");
  return {
    url: window.location.href,
    account,
    locale,
    colorMode: dark ? "dark" : "light",
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    userAgent: navigator.userAgent,
  };
}

interface ReportDrawerProps {
  open: boolean;
  onClose: () => void;
  account?: string;
  report: ReportIssue;
  /** Called with the new issue's URL, then the drawer closes. */
  onFiled: (url: string) => void;
}

/** The drawer that turns "what's wrong and where" into a GitHub issue. */
export function ReportDrawer({ open, onClose, account, report, onFiled }: ReportDrawerProps) {
  const text = useMessages().devPanel.report;
  const { locale } = useLocale();
  const [kind, setKind] = useState<IssueReport["kind"]>("bug");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const submit = (form: FormData) => {
    const field = (name: string) => String(form.get(name) ?? "");
    setError("");
    start(async () => {
      const answer = await report({
        kind,
        title: field("title"),
        details: field("details"),
        steps: field("steps"),
        expected: field("expected"),
        context: context(account, locale),
      });
      if ("url" in answer) {
        onFiled(answer.url);
        close();
        return;
      }
      setError(answer.error === "github" ? `${text.failed} ${answer.message ?? ""}` : text.missing);
    });
  };
  const close = () => {
    onClose();
    setError("");
  };
  return (
    <Drawer
      open={open}
      onClose={close}
      closeLabel={text.close}
      title={text.title}
      description={text.lead}
    >
      <form action={submit} className="flex flex-1 flex-col gap-4">
        <div role="group" aria-label={text.kind} className="flex w-fit rounded-full bg-muted p-1">
          {(["bug", "idea"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={kind === option}
              onClick={() => setKind(option)}
              className={cx(
                "h-9 rounded-full px-4 text-[13px] font-medium transition-colors duration-300",
                kind === option
                  ? "bg-background shadow-[0_6px_18px_-12px_rgb(0_0_0/0.35)]"
                  : "text-muted-foreground",
                FOCUS,
              )}
            >
              {text.kinds[option]}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="text-[14px] font-medium">{text.titleField}</span>
          <input name="title" required maxLength={200} className={cx(INPUT, "h-12")} />
        </label>
        <label className="block">
          <span className="text-[14px] font-medium">
            {kind === "bug" ? text.happened : text.idea}
          </span>
          <textarea name="details" required rows={4} className={cx(INPUT, "py-3")} />
        </label>
        {kind === "bug" && (
          <label className="block">
            <span className="text-[14px] font-medium">{text.steps}</span>
            <textarea
              name="steps"
              rows={3}
              placeholder={text.stepsHint}
              className={cx(INPUT, "py-3")}
            />
          </label>
        )}
        <label className="block">
          <span className="text-[14px] font-medium">
            {kind === "bug" ? text.expected : text.why}
          </span>
          <textarea name="expected" rows={2} className={cx(INPUT, "py-3")} />
        </label>
        <p className="text-[13px] text-muted-foreground">{text.contextHint}</p>
        <div className="sticky bottom-0 mt-auto space-y-3 bg-background pt-4 pb-6 sm:pb-8">
          {error && (
            <p role="alert" className="rounded-2xl bg-coral/12 px-4 py-3 text-[14px]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className={cx(
              "h-12 w-full rounded-full bg-forest text-[15px] font-medium text-[#f8f4ec] transition-colors duration-300 hover:bg-forest/85 disabled:opacity-60 dark:bg-sun dark:text-[#14342a]",
              FOCUS,
            )}
          >
            {busy ? text.sending : text.submit}
          </button>
        </div>
      </form>
    </Drawer>
  );
}
