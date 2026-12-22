"use client";

import { useActionState, useCallback, useState } from "react";
import { FormMessage } from "../../account-pages/shell";
import type { StoryLength } from "../../billing/index";
import { useLocale, useMessages } from "../../i18n/client";
import { format, LANGUAGE_NAMES } from "../../i18n/index";
import { type CatalogueChoice, STORY_LANGUAGES, type StoryLanguage } from "../../stories/index";
import { FieldLabel, PhotoDrop } from "../../story-pages/fields";
import type { NewStoryState } from "../../story-pages/index";
import { cx, Drawer } from "../../ui/index";
import { FIELD, GHOST, PRIMARY } from "./styles";

export interface RemixFormProps {
  action: (state: NewStoryState, formData: FormData) => Promise<NewStoryState>;
  /** The children of the Public Story's first Chapter, as shown: the places to take. */
  places: string[];
  starrable: { id: string; firstName: string }[];
  styles: CatalogueChoice[];
  /** The Public Story's own Style and Language, offered first. */
  style: string;
  language: StoryLanguage;
  length: StoryLength;
  cost: number;
  balance: number;
  provider: { name: string; country: string };
}

/** Remix: the Parent's children take the heroes' places, with a photo each; Style and Language may change. */
export function RemixDrawer(props: RemixFormProps) {
  const messages = useMessages();
  const text = messages.library.remix;
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={PRIMARY}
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
        <RemixForm {...props} onCancel={close} />
      </Drawer>
    </>
  );
}

function RemixForm({
  action,
  places,
  starrable,
  styles,
  style,
  language,
  length,
  cost,
  balance,
  provider,
  onCancel,
}: RemixFormProps & { onCancel: () => void }) {
  const messages = useMessages();
  const { locale } = useLocale();
  const create = messages.stories.create;
  const text = messages.library.remix;
  const errors = { ...create.errors, ...messages.storyOptions.errors };
  const [state, formAction, pending] = useActionState(action, {});
  const [chosen, setChosen] = useState<string[]>(starrable[0] ? [starrable[0].id] : []);
  const enough = balance >= cost;
  const toggle = (id: string) =>
    setChosen((ids) =>
      ids.includes(id)
        ? ids.filter((other) => other !== id)
        : ids.length < places.length
          ? [...ids, id]
          : ids,
    );
  if (starrable.length === 0) {
    return (
      <a href="/account" className="text-sm underline">
        {create.noChildren}
      </a>
    );
  }
  return (
    <form
      action={formAction}
      className="flex flex-1 flex-col gap-7 border-t border-foreground/10 pt-6"
    >
      <input type="hidden" name="length" value={length} />
      <p className="text-[14px] text-muted-foreground">
        {format(text.places, { names: places.join(", ") })}
      </p>
      <fieldset className="space-y-3">
        <FieldLabel as="legend" required>
          {create.starring}
        </FieldLabel>
        {starrable.map((child) => (
          <div key={child.id} className="space-y-3">
            <label className="inline-flex items-center gap-2 text-[14px] font-medium">
              <input
                type="checkbox"
                name="childIds"
                value={child.id}
                checked={chosen.includes(child.id)}
                onChange={() => toggle(child.id)}
                className="size-4 accent-forest dark:accent-sun"
              />
              <bdi>{child.firstName}</bdi>
            </label>
            {chosen.includes(child.id) && (
              <PhotoDrop
                name={`photo-${child.id}`}
                label={format(create.photo, { name: child.firstName })}
                cta={format(create.photoCta, { name: child.firstName })}
                limits={create.photoLimits}
              />
            )}
          </div>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <FieldLabel>{text.style}</FieldLabel>
          <select name="illustrationStyle" defaultValue={style} className={FIELD}>
            {styles.map((item) => (
              <option key={item.id} value={item.id}>
                {item.labels[locale]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <FieldLabel>{text.language}</FieldLabel>
          <select name="language" defaultValue={language} className={FIELD}>
            {STORY_LANGUAGES.map((option) => (
              <option key={option} value={option}>
                {LANGUAGE_NAMES[option]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-muted p-4 text-[13px] leading-[1.55] text-muted-foreground">
        <input
          type="checkbox"
          name="transferConsent"
          value="yes"
          required
          className="mt-0.5 size-4 shrink-0 accent-forest dark:accent-sun"
        />
        <span>
          {format(create.consent, { provider: provider.name, country: provider.country })}
        </span>
      </label>
      <FormMessage tone="error">
        {(state.error && errors[state.error]) || (!enough && create.notEnough)}
      </FormMessage>
      <div className="sticky bottom-0 mt-auto flex flex-col gap-4 border-t border-foreground/10 bg-background pt-5 pb-6 sm:flex-row sm:items-center sm:justify-between sm:pb-8">
        <p className="text-[14px] font-medium tabular-nums">
          {format(create.cost, { cost, balance })}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className={cx(GHOST, "flex-1")}>
            {create.cancel}
          </button>
          <button
            type="submit"
            disabled={pending || !enough || chosen.length === 0}
            aria-busy={pending}
            className={cx(PRIMARY, "flex-1")}
          >
            {text.submit}
          </button>
        </div>
      </div>
    </form>
  );
}
