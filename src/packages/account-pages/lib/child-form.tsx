"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { ar, type DayPickerLocale, enUS, fr } from "react-day-picker/locale";
import type { ChildProfile } from "../../children/index";
import { useLocale, useMessages } from "../../i18n/client";
import type { Locale } from "../../i18n/index";
import { DatePicker } from "../../ui/index";
import { FormMessage, SubmitButton } from "./fields";

const CALENDAR_LOCALES: Record<Locale, DayPickerLocale> = { en: enUS, fr, ar };

/** What a Child Profile form action answers: a save stamp, or the reason it was refused. */
export type ChildFormState = {
  saved?: number;
  error?: "cap-reached" | "read-only" | "not-found" | "firstName" | "birthDate" | "preferences";
};

export type ChildFormAction = (
  state: ChildFormState,
  formData: FormData,
) => Promise<ChildFormState>;

const INPUT =
  "mt-2 block w-full rounded-2xl border border-foreground/15 bg-background px-4 text-[16px] text-foreground transition-[border-color,box-shadow] duration-300 outline-none focus:border-ring focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)]";

interface ChildFormProps {
  action: ChildFormAction;
  child?: Pick<ChildProfile, "firstName" | "birthDate" | "preferences">;
  submitLabel: string;
  /** Called once the profile is saved (e.g. to close the edit form). */
  onSaved?: () => void;
}

/** Create or edit a Child Profile: first name, birth date and free-text preferences. */
export function ChildForm({ action, child, submitLabel, onSaved }: ChildFormProps) {
  const text = useMessages().family.children;
  const [state, formAction, pending] = useActionState(action, {});
  useEffect(() => {
    if (state.saved) onSaved?.();
  }, [state.saved, onSaved]);
  const { locale, direction } = useLocale();
  const [today] = useState(() => new Date());
  const day = (date: Date) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(date);
  const hintId = useId();
  const birthId = useId();
  return (
    // A new key after each save empties the create form.
    <form key={state.saved} action={formAction} className="flex flex-1 flex-col gap-4">
      <label className="block">
        <span className="text-[14px] font-medium">{text.firstName}</span>
        <input
          name="firstName"
          required
          maxLength={60}
          autoComplete="off"
          defaultValue={child?.firstName}
          className={`${INPUT} h-12`}
        />
      </label>
      <div>
        <span id={birthId} className="text-[14px] font-medium">
          {text.birthDate}
        </span>
        <DatePicker
          name="birthDate"
          required
          aria-labelledby={birthId}
          defaultValue={child?.birthDate}
          placeholder={text.pickDate}
          display={day}
          captionLayout="dropdown"
          startMonth={new Date(today.getFullYear() - 18, 0)}
          endMonth={today}
          disabled={{ after: today }}
          locale={CALENDAR_LOCALES[locale]}
          dir={direction}
          className={`${INPUT} h-12 w-full`}
        />
      </div>
      <label className="block">
        <span className="text-[14px] font-medium">{text.preferences}</span>
        <textarea
          name="preferences"
          rows={3}
          maxLength={500}
          defaultValue={child?.preferences}
          aria-describedby={hintId}
          className={`${INPUT} py-3`}
        />
        <span id={hintId} className="mt-1.5 block text-[13px] text-muted-foreground">
          {text.preferencesHint}
        </span>
      </label>
      <div className="sticky bottom-0 mt-auto space-y-3 bg-background pt-6 pb-6 sm:pb-8">
        <FormMessage tone="error">{state.error && text.errors[state.error]}</FormMessage>
        <SubmitButton busy={pending}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
