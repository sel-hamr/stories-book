"use client";

import { useActionState, useCallback, useState } from "react";
import { FormMessage } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { REPORT_REASONS, type ReportResult } from "../../library/index";
import { FieldLabel } from "../../story-pages/fields";
import { cx, Drawer } from "../../ui/index";
import { FIELD, GHOST, GHOST_SMALL, PRIMARY } from "./styles";

export type ReportState = { result?: ReportResult };
export type ReportAction = (state: ReportState, formData: FormData) => Promise<ReportState>;

/** Report: a reason (one hides the Story at once) and an optional note. Open to anyone. */
export function ReportDrawer({ action }: { action: ReportAction }) {
  const messages = useMessages();
  const text = messages.library.report;
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [state, formAction, pending] = useActionState(action, {});
  const [reason, setReason] = useState<string>("");
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={GHOST_SMALL}
      >
        {text.action}
      </button>
      <Drawer
        open={open}
        onClose={close}
        closeLabel={messages.stories.create.close}
        title={
          <>
            {text.title} <span className="text-muted-display">{text.accent}</span>
          </>
        }
        description={text.lead}
      >
        {state.result === "received" ? (
          <p role="status" className="rounded-2xl bg-leaf/15 px-4 py-3 text-[14px]">
            {text.received}
          </p>
        ) : (
          <form
            action={formAction}
            className="flex flex-1 flex-col gap-6 border-t border-foreground/10 pt-6"
          >
            <fieldset className="space-y-2">
              <FieldLabel as="legend" required>
                {text.reason}
              </FieldLabel>
              {REPORT_REASONS.map((value) => (
                <label key={value} className="flex items-center gap-3 text-[15px]">
                  <input
                    type="radio"
                    name="reason"
                    value={value}
                    required
                    checked={reason === value}
                    onChange={() => setReason(value)}
                    className="size-4 accent-forest dark:accent-sun"
                  />
                  {text.reasons[value]}
                </label>
              ))}
              {reason === "no-consent" && (
                <p className="text-[13px] text-muted-foreground">{text.noConsentHint}</p>
              )}
            </fieldset>
            <label className="block">
              <FieldLabel>{text.note}</FieldLabel>
              <textarea
                name="note"
                rows={4}
                maxLength={1000}
                className={cx(FIELD, "h-auto resize-none py-3")}
              />
            </label>
            <FormMessage tone="error">{state.result && text[state.result]}</FormMessage>
            <div className="mt-auto flex gap-2 pb-6">
              <button type="button" onClick={close} className={cx(GHOST, "flex-1")}>
                {messages.stories.create.cancel}
              </button>
              <button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className={cx(PRIMARY, "flex-1")}
              >
                {text.submit}
              </button>
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}
