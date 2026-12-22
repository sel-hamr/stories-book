"use client";

import { useActionState, useCallback, useState } from "react";
import { FormMessage } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { directionOf, format } from "../../i18n/index";
import { MAX_PSEUDONYM, type PublishForm, type PublishResult } from "../../library/index";
import { FieldLabel } from "../../story-pages/fields";
import { cx, Drawer } from "../../ui/index";
import { FIELD, GHOST, GHOST_SMALL, PRIMARY } from "./styles";

export type PublishState = { error?: Exclude<PublishResult["kind"], "published"> };

export interface PublishProps {
  form: PublishForm;
  publish: (state: PublishState, formData: FormData) => Promise<PublishState>;
  unpublish: () => Promise<void>;
}

/** A simple preview of the substitution: whole words, case ignored (the server does it fully). */
function preview(sample: string, swaps: { from: string[]; to: string }[]): string {
  let text = sample;
  for (const swap of swaps) {
    for (const from of swap.from.filter(Boolean)) {
      const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      text = text.replace(
        new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu"),
        swap.to,
      );
    }
  }
  return text;
}

/** Publish (or the public settings once published): how each child appears, and the consent. */
export function PublishDrawer({ form, publish, unpublish }: PublishProps) {
  const messages = useMessages();
  const text = messages.library.publish;
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [state, formAction, pending] = useActionState(publish, {});
  const previous = form.status?.names ?? [];
  const [choices, setChoices] = useState(
    form.cast.map((child) => {
      const before = previous.find((name) => name.name === child.name);
      return {
        shownAs: before?.shownAs ?? ("pseudonym" as const),
        pseudonym: before?.pseudonym ?? child.suggested,
        spellings: before?.spellings.join(", ") ?? "",
      };
    }),
  );
  const set = (index: number, change: Partial<(typeof choices)[number]>) =>
    setChoices((all) =>
      all.map((choice, at) => (at === index ? { ...choice, ...change } : choice)),
    );
  const published = form.status?.published === true;
  const names = form.cast.map((child) => child.name).join(", ");
  const sample = preview(
    form.sample,
    form.cast.flatMap((child, index) => {
      const choice = choices[index];
      if (!choice || choice.shownAs === "real") return [];
      return [
        {
          from: [child.name, ...choice.spellings.split(",").map((s) => s.trim())],
          to: choice.pseudonym,
        },
      ];
    }),
  );
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={GHOST_SMALL}
      >
        {published ? text.manage : text.action}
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
        <form
          action={formAction}
          className="flex flex-1 flex-col gap-7 border-t border-foreground/10 pt-6"
        >
          <p className="text-[14px] font-medium">
            {published ? (
              <a href={`/library/${form.seriesId}`} className="underline">
                {text.published}
              </a>
            ) : (
              text.notPublished
            )}
            {form.status?.hidden?.by === "reports" && <> {messages.library.read.hiddenByReports}</>}
            {form.status?.hidden?.by === "admin" && (
              <>
                {" "}
                {format(messages.library.read.hiddenByAdmin, {
                  reason: form.status.hidden.reason ?? "",
                })}
              </>
            )}
          </p>
          {form.cast.map((child, index) => {
            const choice = choices[index];
            if (!choice) return null;
            return (
              <fieldset key={child.name} className="space-y-3">
                <FieldLabel as="legend">{format(text.child, { name: child.name })}</FieldLabel>
                <div className="flex flex-wrap gap-4 text-[15px]">
                  {(["pseudonym", "real"] as const).map((value) => (
                    <label key={value} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`shownAs-${index}`}
                        value={value}
                        checked={choice.shownAs === value}
                        onChange={() => set(index, { shownAs: value })}
                        className="size-4 accent-forest dark:accent-sun"
                      />
                      {value === "pseudonym" ? text.pseudonym : text.realName}
                    </label>
                  ))}
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] text-muted-foreground">
                    {text.pseudonymLabel}
                  </span>
                  <input
                    name={`pseudonym-${index}`}
                    required
                    maxLength={MAX_PSEUDONYM}
                    value={choice.pseudonym}
                    onChange={(event) => set(index, { pseudonym: event.target.value })}
                    className={FIELD}
                    dir="auto"
                  />
                </label>
                {choice.shownAs === "pseudonym" && (
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] text-muted-foreground">
                      {text.spellings}
                    </span>
                    <input
                      name={`spellings-${index}`}
                      value={choice.spellings}
                      onChange={(event) => set(index, { spellings: event.target.value })}
                      className={FIELD}
                      dir="auto"
                    />
                    <span className="mt-1.5 block text-[12px] text-muted-foreground">
                      {text.spellingsHint}
                    </span>
                  </label>
                )}
              </fieldset>
            );
          })}
          {form.sample && (
            <div className="rounded-2xl bg-muted p-4">
              <p className="text-[13px] text-muted-foreground">{text.preview}</p>
              <p
                className="mt-2 font-display text-[18px]"
                lang={form.language}
                dir={directionOf(form.language)}
              >
                {sample}
              </p>
            </div>
          )}
          <p className="text-[13px] text-muted-foreground">{text.pending}</p>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-muted p-4 text-[13px] leading-[1.55] text-muted-foreground">
            <input
              type="checkbox"
              name="consent"
              value="yes"
              required
              className="mt-0.5 size-4 shrink-0 accent-forest dark:accent-sun"
            />
            <span>{format(text.consent, { names })}</span>
          </label>
          <FormMessage tone="error">{state.error && text.errors[state.error]}</FormMessage>
          <div className="sticky bottom-0 mt-auto flex flex-wrap gap-2 border-t border-foreground/10 bg-background pt-5 pb-6">
            {published && (
              <button
                type="button"
                className={cx(GHOST, "flex-1")}
                onClick={async () => {
                  if (!window.confirm(text.unpublishConfirm)) return;
                  await unpublish();
                  close();
                }}
              >
                {text.unpublish}
              </button>
            )}
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className={cx(PRIMARY, "flex-1")}
            >
              {published ? text.update : text.submit}
            </button>
          </div>
        </form>
      </Drawer>
    </>
  );
}
