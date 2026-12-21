"use client";

import { type ReactNode, useEffect, useState } from "react";
import { cx } from "../../ui/index";

/** Focus ring for a label that wraps a visually hidden input. */
const HAS_FOCUS =
  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";

/** A field's label row: name, required star, and an optional note at the end. */
export function FieldLabel({
  children,
  required = false,
  note,
  as: Tag = "span",
  id,
}: {
  children: ReactNode;
  required?: boolean;
  note?: ReactNode;
  as?: "span" | "legend";
  id?: string;
}) {
  return (
    <Tag id={id} className="mb-2.5 flex w-full items-baseline justify-between gap-3">
      <span className="text-[15px] font-medium">
        {children}
        {required && (
          <span aria-hidden className="ms-1 text-coral">
            *
          </span>
        )}
      </span>
      {note && <span className="text-[13px] text-muted-foreground tabular-nums">{note}</span>}
    </Tag>
  );
}

interface Option {
  value: string;
  label: string;
  hint?: string;
}

/** One-of-many as a pill track: the chosen option lifts out as a card. */
export function Segmented({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <FieldLabel as="legend">{label}</FieldLabel>
      <div className="flex gap-1 rounded-2xl bg-muted p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cx(
              "flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-2 text-center text-[14px] text-muted-foreground transition-[background-color,color,box-shadow] duration-300 hover:text-foreground",
              "has-[:checked]:bg-background has-[:checked]:font-medium has-[:checked]:text-foreground has-[:checked]:shadow-[0_6px_18px_-12px_rgb(0_0_0/0.4)]",
              HAS_FOCUS,
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
            {option.hint && (
              <span className="text-[12px] font-normal text-muted-foreground">{option.hint}</span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One-of-many as a row of outlined chips, for longer lists. */
export function Chips({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: Option[];
}) {
  return (
    <fieldset>
      <FieldLabel as="legend">{label}</FieldLabel>
      <div className="flex flex-wrap gap-2">
        {options.map((option, index) => (
          <label
            key={option.value}
            className={cx(
              "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-foreground/12 px-4 text-[14px] text-muted-foreground transition-[background-color,color,border-color] duration-300 hover:border-foreground/25 hover:text-foreground",
              "has-[:checked]:border-forest has-[:checked]:bg-forest has-[:checked]:text-[#f8f4ec] dark:has-[:checked]:border-sun dark:has-[:checked]:bg-sun dark:has-[:checked]:text-[#14342a]",
              HAS_FOCUS,
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={index === 0}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A striped drop area for one photo, with a preview once a file is picked. */
export function PhotoDrop({
  name,
  label,
  cta,
  limits,
}: {
  name: string;
  label: string;
  cta: string;
  limits: string;
}) {
  const [picked, setPicked] = useState<{ name: string; url: string } | null>(null);
  // Free the last preview when it is replaced or the drop area goes away.
  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.url);
    },
    [picked],
  );
  const pick = (file: File | undefined) =>
    setPicked(file ? { name: file.name, url: URL.createObjectURL(file) } : null);
  return (
    <label
      className={cx(
        "relative flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border border-dashed border-foreground/20 p-5 text-center transition-colors duration-300 hover:border-foreground/40",
        "bg-[repeating-linear-gradient(135deg,transparent_0_14px,color-mix(in_srgb,var(--foreground)_4%,transparent)_14px_28px)]",
        HAS_FOCUS,
      )}
    >
      <input
        type="file"
        name={name}
        required
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => pick(event.target.files?.[0])}
        className="sr-only"
      />
      {picked ? (
        <>
          {/* biome-ignore lint/performance/noImgElement: a local blob preview, not an optimisable asset */}
          <img src={picked.url} alt="" className="size-16 rounded-2xl object-cover" />
          <span className="max-w-full truncate text-[14px] font-medium">
            <bdi>{picked.name}</bdi>
          </span>
          <span className="text-[12px] text-muted-foreground">{label}</span>
        </>
      ) : (
        <>
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-6"
          >
            <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" />
          </svg>
          <span className="text-[14px] font-medium">{cta}</span>
          <span className="text-[12px] text-muted-foreground">{limits}</span>
        </>
      )}
    </label>
  );
}
