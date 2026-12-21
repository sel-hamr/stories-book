"use client";

import { useTransition } from "react";
import type { ChildProfile } from "../../children/index";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx } from "../../ui/index";
import type { ChildFormAction } from "./child-form";

export interface ChildProfileActions {
  create: ChildFormAction;
  update: (id: string, ...args: Parameters<ChildFormAction>) => ReturnType<ChildFormAction>;
  remove: (id: string) => Promise<void>;
}

/** Brand colours for the initial, picked from the name so a child keeps theirs. */
const COLOURS = ["bg-sun", "bg-coral", "bg-leaf", "bg-lilac", "bg-sky", "bg-berry"];

function colourOf(name: string) {
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0) ?? 0;
  return COLOURS[sum % COLOURS.length];
}

/** A child's initial in their colour. */
export function Initial({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center rounded-full font-display leading-none font-medium text-[#14342a]",
        colourOf(name),
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

const SMALL_BUTTON =
  "rounded-full border border-foreground/15 px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-300 hover:bg-foreground/5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

interface ChildRowProps {
  child: ChildProfile;
  onEdit: () => void;
  onRemove: (id: string) => Promise<void>;
}

/** A Child Profile in the drawer's list: initial, name, birth date, Edit and Delete. */
export function ChildRow({ child, onEdit, onRemove }: ChildRowProps) {
  const text = useMessages().family.children;
  const { locale } = useLocale();
  const [removing, startRemove] = useTransition();
  const born = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${child.birthDate}T00:00:00Z`),
  );
  const remove = () => {
    if (!window.confirm(format(text.confirmDelete, { name: child.firstName }))) return;
    startRemove(() => onRemove(child.id));
  };
  return (
    <li className={cx("rounded-3xl bg-muted p-4", child.readOnly && "opacity-70")}>
      <div className="flex items-center gap-4">
        <Initial name={child.firstName} className="size-12 text-[22px]" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[19px] leading-tight font-medium">
            <bdi>{child.firstName}</bdi>
          </p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            <bdi>{born}</bdi>
            {child.readOnly && <> · {text.readOnly}</>}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          {!child.readOnly && (
            <button type="button" className={SMALL_BUTTON} onClick={onEdit}>
              {text.edit}
            </button>
          )}
          <button type="button" className={SMALL_BUTTON} onClick={remove} disabled={removing}>
            {text.delete}
          </button>
        </div>
      </div>
      {child.readOnly && (
        <p className="mt-3 text-[13px] leading-[1.5] text-muted-foreground">{text.readOnlyHint}</p>
      )}
    </li>
  );
}
