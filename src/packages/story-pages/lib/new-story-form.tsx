"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "../../account-pages/shell";
import type { StoryLength } from "../../billing/index";
import { useLocale, useMessages } from "../../i18n/client";
import { format, LANGUAGE_NAMES, type Messages } from "../../i18n/index";
import {
  type CatalogueChoice,
  READING_LEVELS,
  STORY_LANGUAGES,
  type StoryLanguage,
} from "../../stories/index";
import { cx } from "../../ui/index";
import { Chips, FieldLabel, PhotoDrop, Segmented } from "./new-story-fields";
import { SecondaryFields, StartFields } from "./story-start-fields";
import { FIELD, FOCUS, GHOST, PRIMARY } from "./styles";

type Errors = Messages["stories"]["create"]["errors"] & Messages["storyOptions"]["errors"];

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
  /** Illustrations are drawn in HD on this Plan. */
  hd?: boolean;
  /** The catalogue's Themes, Illustration Styles and Tones on offer. */
  themes: CatalogueChoice[];
  styles: CatalogueChoice[];
  tones: CatalogueChoice[];
}

/** Start (Theme, idea or own text), starring children with one photo each, options, consent, the cost and the actions. */
export function NewStoryForm({
  action,
  starrable,
  costs,
  balance,
  language,
  provider,
  hd = false,
  themes,
  styles,
  tones,
  onCancel,
}: NewStoryFormProps & { onCancel: () => void }) {
  const messages = useMessages();
  const { locale } = useLocale();
  const labelled = (items: CatalogueChoice[]) =>
    items.map((item) => ({ value: item.id, label: item.labels[locale] }));
  const text = messages.stories.create;
  const errors: Errors = { ...text.errors, ...messages.storyOptions.errors };
  const [state, formAction, pending] = useActionState(action, {});
  const [starring, setStarring] = useState<string[]>(starrable[0] ? [starrable[0].id] : []);
  const [length, setLength] = useState<string>(costs[0]?.length ?? "short");
  const cost = costs.find((entry) => entry.length === length)?.cost ?? 0;
  const enough = balance >= cost;
  const toggle = (id: string) =>
    setStarring((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  if (starrable.length === 0) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-3xl border border-dashed border-foreground/20 p-6 text-center">
        <a href="/account" className={cx("max-w-[32ch] text-sm text-pretty underline", FOCUS)}>
          {text.noChildren}
        </a>
      </div>
    );
  }
  return (
    <form action={formAction} className="flex flex-1 flex-col">
      <div className="grid gap-x-10 gap-y-7 border-t border-foreground/10 pt-6 lg:grid-cols-2">
        <div className="space-y-7">
          <fieldset>
            <FieldLabel as="legend" required>
              {text.starring}
            </FieldLabel>
            <div className="flex flex-wrap gap-2">
              {starrable.map((child) => (
                <label
                  key={child.id}
                  className={cx(
                    "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-foreground/12 ps-2 pe-4 text-[14px] font-medium transition-[background-color,border-color] duration-300 hover:border-foreground/25",
                    "has-[:checked]:border-transparent has-[:checked]:bg-muted",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  )}
                >
                  <input
                    type="checkbox"
                    name="childIds"
                    value={child.id}
                    checked={starring.includes(child.id)}
                    onChange={() => toggle(child.id)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="grid size-6 place-items-center rounded-full border border-foreground/20 text-[12px] text-transparent transition-colors duration-300 peer-checked:border-forest peer-checked:bg-forest peer-checked:text-[#f8f4ec] dark:peer-checked:border-sun dark:peer-checked:bg-sun dark:peer-checked:text-[#14342a]"
                  >
                    ✓
                  </span>
                  <bdi>{child.firstName}</bdi>
                </label>
              ))}
            </div>
          </fieldset>
          {starring.length > 0 && (
            <div className={cx("grid gap-3", starring.length > 1 && "sm:grid-cols-2")}>
              {starrable
                .filter((child) => starring.includes(child.id))
                .map((child) => (
                  <PhotoDrop
                    key={child.id}
                    name={`photo-${child.id}`}
                    label={format(text.photo, { name: child.firstName })}
                    cta={format(text.photoCta, { name: child.firstName })}
                    limits={text.photoLimits}
                  />
                ))}
            </div>
          )}
          <StartFields label={text.prompt} placeholder={text.promptPlaceholder} themes={themes} />
          <SecondaryFields />
        </div>
        <div className="space-y-7">
          <Segmented
            name="length"
            label={text.length}
            value={length}
            onChange={setLength}
            options={costs.map((entry) => ({
              value: entry.length,
              label: text.lengths[entry.length],
              hint: text.lengthPages[entry.length],
            }))}
          />
          <Chips name="illustrationStyle" label={text.style} options={labelled(styles)} />
          <Chips name="tone" label={text.tone} options={labelled(tones)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldLabel>{text.readingLevel}</FieldLabel>
              <select name="readingLevel" defaultValue="auto" className={cx(FIELD, "h-12")}>
                {(["auto", ...READING_LEVELS] as const).map((level) => (
                  <option key={level} value={level}>
                    {level === "auto" ? text.readingLevelAuto : text.readingLevels[level]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <FieldLabel>{text.language}</FieldLabel>
              <select name="language" defaultValue={language} className={cx(FIELD, "h-12")}>
                {STORY_LANGUAGES.map((option) => (
                  <option key={option} value={option}>
                    {LANGUAGE_NAMES[option]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {hd && <p className="text-[13px] text-muted-foreground">{messages.storyOptions.hd}</p>}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-muted p-4 text-[13px] leading-[1.55] text-muted-foreground">
            <input
              type="checkbox"
              name="transferConsent"
              value="yes"
              required
              className="mt-0.5 size-4 shrink-0 accent-forest dark:accent-sun"
            />
            <span>
              {format(text.consent, { provider: provider.name, country: provider.country })}
            </span>
          </label>
        </div>
      </div>
      <div className="space-y-3 pt-6 empty:hidden">
        {!enough && (
          <FormMessage tone="error">
            <a href="/account" className="underline">
              {text.notEnough}
            </a>
          </FormMessage>
        )}
        <FormMessage tone="error">{state.error && errors[state.error]}</FormMessage>
      </div>
      <div className="sticky bottom-0 mt-auto border-t border-foreground/10 bg-background pt-5 pb-6 sm:pb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2.5 text-[14px] font-medium tabular-nums">
            <span
              aria-hidden
              className={cx(
                "size-2 rounded-full",
                enough
                  ? "bg-leaf shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-leaf)_22%,transparent)]"
                  : "bg-coral shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-coral)_22%,transparent)]",
              )}
            />
            {format(text.cost, { cost, balance })}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className={cx(GHOST, "flex-1")}>
              {text.cancel}
            </button>
            <button
              type="submit"
              disabled={pending || !enough || starring.length === 0}
              aria-busy={pending}
              className={cx(PRIMARY, "flex-1")}
            >
              {text.submit}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
