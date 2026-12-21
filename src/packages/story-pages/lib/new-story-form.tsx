"use client";

import { useActionState, useMemo, useState } from "react";
import { FormMessage } from "../../account-pages/shell";
import type { StoryLength } from "../../billing/index";
import { useMessages } from "../../i18n/client";
import { format, LANGUAGE_NAMES, type Messages } from "../../i18n/index";
import {
  ILLUSTRATION_STYLES,
  READING_LEVELS,
  STORY_LANGUAGES,
  type StoryLanguage,
  TONES,
} from "../../stories/index";
import { INPUT, PRIMARY } from "./styles";

type Errors = Messages["stories"]["create"]["errors"];

/** What the create action answers when it does not redirect to the new Story. */
export type NewStoryState = { error?: keyof Errors };

export interface StarrableChild {
  id: string;
  firstName: string;
}

export interface NewStoryFormProps {
  action: (state: NewStoryState, formData: FormData) => Promise<NewStoryState>;
  starrable: StarrableChild[];
  /** Credits each allowed length costs. */
  costs: { length: StoryLength; cost: number }[];
  balance: number;
  language: StoryLanguage;
  provider: { name: string; country: string };
}

function Choice({
  name,
  label,
  options,
  labels,
  defaultValue,
}: {
  name: string;
  label: string;
  options: readonly string[];
  labels: Record<string, string>;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-[14px] font-medium">{label}</span>
      <select name={name} defaultValue={defaultValue ?? options[0]} className={`${INPUT} h-12`}>
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option] ?? option}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Prompt, starring children with one photo each, options, consent and the Credit cost. */
export function NewStoryForm({
  action,
  starrable,
  costs,
  balance,
  language,
  provider,
}: NewStoryFormProps) {
  const { stories } = useMessages();
  const text = stories.create;
  const [state, formAction, pending] = useActionState(action, {});
  const [starring, setStarring] = useState<string[]>(starrable[0] ? [starrable[0].id] : []);
  const [length, setLength] = useState(costs[0]?.length ?? "short");
  const cost = useMemo(
    () => costs.find((entry) => entry.length === length)?.cost ?? 0,
    [costs, length],
  );
  const enough = balance >= cost;
  const toggle = (id: string) =>
    setStarring((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  if (starrable.length === 0) {
    return (
      <p className="text-muted-foreground">
        <a href="/account" className="underline">
          {text.noChildren}
        </a>
      </p>
    );
  }
  return (
    <form action={formAction} className="max-w-[640px] space-y-6">
      <label className="block">
        <span className="text-[14px] font-medium">{text.prompt}</span>
        <textarea name="prompt" required rows={4} maxLength={1000} className={`${INPUT} py-3`} />
        <span className="mt-1.5 block text-[13px] text-muted-foreground">{text.promptHint}</span>
      </label>
      <fieldset className="space-y-4">
        <legend className="text-[14px] font-medium">{text.starring}</legend>
        {starrable.map((child) => (
          <div key={child.id} className="rounded-3xl border border-foreground/12 p-4">
            <label className="flex items-center gap-3 text-[16px]">
              <input
                type="checkbox"
                name="childIds"
                value={child.id}
                checked={starring.includes(child.id)}
                onChange={() => toggle(child.id)}
              />
              <bdi>{child.firstName}</bdi>
            </label>
            {starring.includes(child.id) && (
              <label className="mt-3 block">
                <span className="text-[14px]">{format(text.photo, { name: child.firstName })}</span>
                <input
                  type="file"
                  name={`photo-${child.id}`}
                  required
                  accept="image/jpeg,image/png,image/webp"
                  className="mt-2 block text-[14px]"
                />
                <span className="mt-1.5 block text-[13px] text-muted-foreground">
                  {text.photoHint}
                </span>
              </label>
            )}
          </div>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-[14px] font-medium">{text.length}</span>
          <select
            name="length"
            value={length}
            onChange={(event) => setLength(event.target.value as typeof length)}
            className={`${INPUT} h-12`}
          >
            {costs.map((entry) => (
              <option key={entry.length} value={entry.length}>
                {text.lengths[entry.length]}
              </option>
            ))}
          </select>
        </label>
        <Choice
          name="readingLevel"
          label={text.readingLevel}
          options={["auto", ...READING_LEVELS]}
          labels={{ auto: text.readingLevelAuto, ...text.readingLevels }}
        />
        <Choice
          name="illustrationStyle"
          label={text.style}
          options={ILLUSTRATION_STYLES}
          labels={text.styles}
        />
        <Choice name="tone" label={text.tone} options={TONES} labels={text.tones} />
        <Choice
          name="language"
          label={text.language}
          options={STORY_LANGUAGES}
          labels={LANGUAGE_NAMES}
          defaultValue={language}
        />
      </div>
      <label className="flex items-start gap-3 text-[14px] leading-[1.5]">
        <input type="checkbox" name="transferConsent" value="yes" required className="mt-1" />
        <span>{format(text.consent, { provider: provider.name, country: provider.country })}</span>
      </label>
      <p className="text-[15px] font-medium">{format(text.cost, { cost, balance })}</p>
      {!enough && (
        <FormMessage tone="error">
          <a href="/account" className="underline">
            {text.notEnough}
          </a>
        </FormMessage>
      )}
      <FormMessage tone="error">{state.error && text.errors[state.error]}</FormMessage>
      <button
        type="submit"
        disabled={pending || !enough || starring.length === 0}
        className={PRIMARY}
      >
        {text.submit}
      </button>
    </form>
  );
}
