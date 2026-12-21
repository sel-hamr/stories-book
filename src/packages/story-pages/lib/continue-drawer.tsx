"use client";

import { useActionState, useCallback, useState } from "react";
import { FormMessage } from "../../account-pages/shell";
import type { StoryLength } from "../../billing/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx, Drawer } from "../../ui/index";
import { FieldLabel, PhotoDrop, Segmented } from "./new-story-fields";
import type { NewStoryState, StarrableChild } from "./new-story-form";
import { SecondaryFields } from "./story-start-fields";
import { FIELD, GHOST, PRIMARY } from "./styles";

const PROMPT_MAX = 1000;

export interface ContinueFormProps {
  action: (state: NewStoryState, formData: FormData) => Promise<NewStoryState>;
  /** Who stars already: they keep their Avatar. */
  starring: string[];
  /** Child Profiles that may join, with a photo of their own. */
  joinable: StarrableChild[];
  costs: { length: StoryLength; cost: number }[];
  balance: number;
  inheritedSecondary: number;
  provider: { name: string; country: string };
}

/** The Continue button and its drawer: what happens next, length, and who joins. */
export function ContinueDrawer(props: ContinueFormProps) {
  const messages = useMessages();
  const text = messages.storyOptions.continue;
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
        <ContinueForm {...props} onCancel={close} />
      </Drawer>
    </>
  );
}

function ContinueForm({
  action,
  starring,
  joinable,
  costs,
  balance,
  inheritedSecondary,
  provider,
  onCancel,
}: ContinueFormProps & { onCancel: () => void }) {
  const messages = useMessages();
  const create = messages.stories.create;
  const text = messages.storyOptions.continue;
  const errors = { ...create.errors, ...messages.storyOptions.errors };
  const [state, formAction, pending] = useActionState(action, {});
  const [length, setLength] = useState<string>(costs[0]?.length ?? "short");
  const [prompt, setPrompt] = useState("");
  const [joining, setJoining] = useState<string[]>([]);
  const cost = costs.find((entry) => entry.length === length)?.cost ?? 0;
  const enough = balance >= cost;
  const toggle = (id: string) =>
    setJoining((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  return (
    <form
      action={formAction}
      className="flex flex-1 flex-col gap-7 border-t border-foreground/10 pt-6"
    >
      <p className="text-[14px] text-muted-foreground">
        {format(text.inherited, { names: starring.join(", ") })}
      </p>
      <label className="block">
        <FieldLabel required note={`${prompt.length}/${PROMPT_MAX}`}>
          {text.prompt}
        </FieldLabel>
        <textarea
          name="prompt"
          required
          rows={4}
          maxLength={PROMPT_MAX}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={text.promptPlaceholder}
          className={cx(FIELD, "resize-none py-3")}
        />
      </label>
      <Segmented
        name="length"
        label={create.length}
        value={length}
        onChange={setLength}
        options={costs.map((entry) => ({
          value: entry.length,
          label: create.lengths[entry.length],
          hint: create.lengthPages[entry.length],
        }))}
      />
      {joinable.length > 0 && (
        <fieldset className="space-y-3">
          <FieldLabel as="legend">{text.addChildren}</FieldLabel>
          {joinable.map((child) => (
            <div key={child.id} className="space-y-3">
              <label className="inline-flex items-center gap-2 text-[14px] font-medium">
                <input
                  type="checkbox"
                  name="addChildIds"
                  value={child.id}
                  checked={joining.includes(child.id)}
                  onChange={() => toggle(child.id)}
                  className="size-4 accent-forest dark:accent-sun"
                />
                <bdi>{child.firstName}</bdi>
              </label>
              {joining.includes(child.id) && (
                <PhotoDrop
                  name={`photo-${child.id}`}
                  label={format(create.photo, { name: child.firstName })}
                  cta={format(create.photoCta, { name: child.firstName })}
                  limits={create.photoLimits}
                />
              )}
            </div>
          ))}
          {joining.length > 0 && (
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
          )}
        </fieldset>
      )}
      <SecondaryFields inherited={inheritedSecondary} />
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
            disabled={pending || !enough}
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
