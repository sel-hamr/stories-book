"use client";

import { useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { type CatalogueChoice, MAX_SECONDARY_CHARACTERS } from "../../stories/index";
import { cx } from "../../ui/index";
import { Chips, FieldLabel, Segmented } from "./new-story-fields";
import { FIELD } from "./styles";

const PROMPT_MAX = 1000;
const OWN_TEXT_MAX = 8000;
const MODES = ["theme", "prompt", "own-text"] as const;

/** How the Story starts: a Theme, the Parent's idea, or their own text. Posts `startMode`. */
export function StartFields({
  placeholder,
  label,
  themes,
}: {
  placeholder: string;
  label: string;
  /** The catalogue's Themes on offer. */
  themes: CatalogueChoice[];
}) {
  const text = useMessages().storyOptions;
  const { locale } = useLocale();
  const [mode, setMode] = useState<string>("prompt");
  const [prompt, setPrompt] = useState("");
  const [own, setOwn] = useState("");
  return (
    <div className="space-y-5">
      <Segmented
        name="startMode"
        label={text.start}
        value={mode}
        onChange={setMode}
        options={MODES.filter((value) => value !== "theme" || themes.length > 0).map((value) => ({
          value,
          label: text.modes[value],
        }))}
      />
      {mode === "theme" && (
        <Chips
          name="theme"
          label={text.theme}
          options={themes.map((theme) => ({ value: theme.id, label: theme.labels[locale] }))}
        />
      )}
      {mode === "prompt" && (
        <label className="block">
          <FieldLabel required note={`${prompt.length}/${PROMPT_MAX}`}>
            {label}
          </FieldLabel>
          <textarea
            name="prompt"
            required
            rows={4}
            maxLength={PROMPT_MAX}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={placeholder}
            className={cx(FIELD, "resize-none py-3")}
          />
        </label>
      )}
      {mode === "own-text" && (
        <label className="block">
          <FieldLabel required note={`${own.length}/${OWN_TEXT_MAX}`}>
            {text.ownText}
          </FieldLabel>
          <textarea
            name="ownText"
            required
            rows={8}
            maxLength={OWN_TEXT_MAX}
            value={own}
            onChange={(event) => setOwn(event.target.value)}
            className={cx(FIELD, "resize-y py-3")}
          />
          <span className="mt-1.5 block text-[13px] text-muted-foreground">{text.ownTextHint}</span>
        </label>
      )}
    </div>
  );
}

/** Up to the slots left (3 minus the inherited ones) Secondary Characters, text only. */
export function SecondaryFields({ inherited = 0 }: { inherited?: number }) {
  const text = useMessages().storyOptions;
  const slots = MAX_SECONDARY_CHARACTERS - inherited;
  if (slots <= 0) return null;
  return (
    <fieldset>
      <FieldLabel as="legend">{text.secondary}</FieldLabel>
      <div className="space-y-2">
        {Array.from({ length: slots }, (_, index) => (
          <input
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed, unordered slots
            key={index}
            name="secondaryCharacters"
            maxLength={200}
            aria-label={`${text.secondary} ${index + 1}`}
            placeholder={index === 0 ? text.secondaryPlaceholder : undefined}
            className={cx(FIELD, "h-12")}
          />
        ))}
      </div>
      <span className="mt-1.5 block text-[13px] text-muted-foreground">{text.secondaryHint}</span>
    </fieldset>
  );
}
