"use client";

import { useState } from "react";
import { useMessages } from "../../i18n/client";
import { MAX_SECONDARY_CHARACTERS, THEMES, type Theme } from "../../stories/index";
import { cx } from "../../ui/index";
import { Chips, FieldLabel, Segmented } from "./new-story-fields";
import { FIELD } from "./styles";

const PROMPT_MAX = 1000;
const OWN_TEXT_MAX = 8000;
const MODES = ["theme", "prompt", "own-text"] as const;

/** How the Story starts: a Theme, the Parent's idea, or their own text. Posts `startMode`. */
export function StartFields({ placeholder, label }: { placeholder: string; label: string }) {
  const text = useMessages().storyOptions;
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
        options={MODES.map((value) => ({ value, label: text.modes[value] }))}
      />
      {mode === "theme" && (
        <Chips
          name="theme"
          label={text.theme}
          options={(Object.keys(THEMES) as Theme[]).map((value) => ({
            value,
            label: text.themes[value],
          }))}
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
