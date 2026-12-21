"use client";

import { useCallback, useState, useTransition } from "react";
import type { ChildProfile } from "../../children/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx } from "../../ui/index";
import { ChildForm, type ChildFormAction } from "./child-form";
import { FormMessage } from "./fields";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const SMALL_BUTTON = cx(
  "rounded-full border border-foreground/15 px-4 py-1.5 text-[13px] font-medium transition-colors duration-300 hover:bg-muted disabled:opacity-60",
  FOCUS,
);

export interface ChildProfileActions {
  create: ChildFormAction;
  update: (id: string, ...args: Parameters<ChildFormAction>) => ReturnType<ChildFormAction>;
  remove: (id: string) => Promise<void>;
}

interface ChildProfilesProps {
  profiles: ChildProfile[];
  cap: number;
  planName: string;
  actions: ChildProfileActions;
}

function ChildCard({ child, actions }: { child: ChildProfile; actions: ChildProfileActions }) {
  const text = useMessages().family.children;
  const [editing, setEditing] = useState(false);
  const [removing, startRemove] = useTransition();
  const close = useCallback(() => setEditing(false), []);
  const update = useCallback<ChildFormAction>(
    (state, formData) => actions.update(child.id, state, formData),
    [actions, child.id],
  );
  const remove = () => {
    if (!window.confirm(format(text.confirmDelete, { name: child.firstName }))) return;
    startRemove(() => actions.remove(child.id));
  };
  return (
    <li className="rounded-3xl border border-foreground/12 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[17px] font-medium">
            <bdi>{child.firstName}</bdi>
            {child.readOnly && (
              <span className="ms-3 rounded-full bg-foreground/8 px-3 py-1 text-[12px] font-medium">
                {text.readOnly}
              </span>
            )}
          </p>
          <p className="mt-1 text-[14px] text-muted-foreground">
            <bdi>{child.birthDate}</bdi>
            {child.preferences && <> · {child.preferences}</>}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {!child.readOnly && (
            <button type="button" className={SMALL_BUTTON} onClick={() => setEditing(!editing)}>
              {editing ? text.cancel : text.edit}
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
      {editing && (
        <div className="mt-5">
          <ChildForm action={update} child={child} submitLabel={text.save} onSaved={close} />
        </div>
      )}
    </li>
  );
}

/** The Account's Child Profiles: list, edit, delete, and add while under the Plan's cap. */
export function ChildProfiles({ profiles, cap, planName, actions }: ChildProfilesProps) {
  const text = useMessages().family.children;
  const full = profiles.length >= cap;
  return (
    <section aria-labelledby="children-title" className="space-y-6">
      <div>
        <h2 id="children-title" className="text-[22px] font-medium tracking-[-0.02em]">
          {text.title}
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          {format(text.cap, { count: profiles.length, cap, plan: planName })}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {profiles.length === 0 ? (
          <div className="flex min-h-40 items-center justify-center rounded-3xl border border-dashed border-foreground/15 p-6 text-center">
            <p className="text-sm text-muted-foreground text-pretty">{text.empty}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {profiles.map((child) => (
              <ChildCard key={child.id} child={child} actions={actions} />
            ))}
          </ul>
        )}
        {full ? (
          <FormMessage tone="info">{format(text.capReached, { plan: planName })}</FormMessage>
        ) : (
          <div className="rounded-3xl bg-muted/60 p-6">
            <h3 className="mb-4 text-base font-semibold">{text.add}</h3>
            <ChildForm action={actions.create} submitLabel={text.add} />
          </div>
        )}
      </div>
    </section>
  );
}
