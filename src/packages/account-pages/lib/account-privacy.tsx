"use client";

import { useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx } from "../../ui/index";
import { FormMessage } from "./fields";

/** A consent as the Parent sees it: what they agreed to, and when. */
export interface ConsentSummary {
  id: string;
  type: "personalisation" | "transfer-abroad" | "publishing";
  createdAt: Date;
  /** Who the photo went to, for a transfer abroad. */
  provider?: string;
  /** The child it was about, when it names one. */
  firstName?: string;
}

/** What deleting the Account answers when it doesn't sign the Parent out. */
export type DeleteAccountResult = { error: "admin" | "confirm" };

export interface PrivacyActions {
  deleteAccount: (confirmation: string) => Promise<DeleteAccountResult>;
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/** The consents the Parent gave, and deleting the Account with everything it owns. */
export function AccountPrivacy({
  consents,
  actions,
}: {
  consents: ConsentSummary[];
  actions: PrivacyActions;
}) {
  const text = useMessages().auth.privacy;
  const { locale } = useLocale();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const remove = async (formData: FormData) => {
    if (!window.confirm(text.confirm)) return;
    setBusy(true);
    const result = await actions.deleteAccount(String(formData.get("confirmation") ?? ""));
    setBusy(false);
    setError(text.errors[result.error]);
  };
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="consents-title" className="space-y-4">
        <h2 id="consents-title" className="text-[22px] font-medium tracking-[-0.02em]">
          {text.consentsTitle}
        </h2>
        {consents.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">{text.noConsents}</p>
        ) : (
          <ul className="space-y-2 text-[14px]">
            {consents.map((consent) => (
              <li key={consent.id} className="flex flex-wrap justify-between gap-x-4">
                <span>
                  {format(text.types[consent.type], {
                    provider: consent.provider ?? "",
                    name: consent.firstName ?? "",
                  })}
                </span>
                <time
                  className="text-muted-foreground tabular-nums"
                  dateTime={consent.createdAt.toISOString()}
                >
                  {day.format(consent.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="delete-account-title" className="space-y-4">
        <h2 id="delete-account-title" className="text-[22px] font-medium tracking-[-0.02em]">
          {text.deleteTitle}
        </h2>
        <p className="text-[14px] text-muted-foreground">{text.deleteLead}</p>
        <form action={remove} className="space-y-3">
          <label className="block text-[14px]">
            {text.typeDelete}
            <input
              name="confirmation"
              required
              autoComplete="off"
              className="mt-2 block h-12 w-full rounded-2xl border border-foreground/15 bg-background px-4 text-[16px] outline-none focus:border-ring"
            />
          </label>
          <FormMessage tone="error">{error}</FormMessage>
          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className={cx(
              "inline-flex h-12 items-center rounded-full bg-coral px-6 text-[15px] font-medium text-white disabled:opacity-60",
              FOCUS,
            )}
          >
            {text.deleteSubmit}
          </button>
        </form>
      </section>
    </div>
  );
}
