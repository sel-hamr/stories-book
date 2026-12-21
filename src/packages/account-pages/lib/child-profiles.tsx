"use client";

import { useCallback, useState } from "react";
import type { ChildProfile } from "../../children/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx, Drawer } from "../../ui/index";
import { type ChildProfileActions, ChildRow, Initial } from "./child-card";
import { ChildForm, type ChildFormAction } from "./child-form";
import { FormMessage } from "./fields";

export type { ChildProfileActions };

interface ChildProfilesProps {
  profiles: ChildProfile[];
  cap: number;
  planName: string;
  actions: ChildProfileActions;
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const PILL = cx(
  "inline-flex h-12 items-center gap-3 rounded-full bg-forest ps-2 pe-5 text-[14px] font-semibold whitespace-nowrap text-[#f8f4ec] transition-[background-color,scale] duration-300 hover:bg-forest/85 active:scale-[0.97] disabled:opacity-50 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
  FOCUS,
);
const PLUS = (
  <span
    aria-hidden
    className="grid size-8 place-items-center rounded-full bg-sun text-[18px] leading-none text-[#14342a] dark:bg-[#14342a] dark:text-sun"
  >
    +
  </span>
);

/** The list, the add form, or the edit form of one profile. */
type View = "list" | "new" | ChildProfile;

/** The Account's Child Profiles: a pill that opens a drawer with the list, add and edit. */
export function ChildProfiles({ profiles, cap, planName, actions }: ChildProfilesProps) {
  const text = useMessages().family.children;
  const full = profiles.length >= cap;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("list");
  const close = useCallback(() => setOpen(false), []);
  const show = (next: View) => {
    setView(next);
    setOpen(true);
  };
  const back = useCallback(() => setView("list"), []);
  const editing = typeof view === "object" ? view : null;
  const update = useCallback<ChildFormAction>(
    (state, formData) =>
      editing ? actions.update(editing.id, state, formData) : Promise.resolve(state),
    [actions, editing],
  );
  const capLine = format(text.cap, { count: profiles.length, cap, plan: planName });
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-haspopup="dialog" onClick={() => show("list")} className={PILL}>
        {profiles.length > 0 ? (
          <span aria-hidden className="flex -space-x-2 rtl:space-x-reverse">
            {profiles.slice(0, 3).map((child) => (
              <Initial
                key={child.id}
                name={child.firstName}
                className="size-8 text-[15px] ring-2 ring-forest dark:ring-sun"
              />
            ))}
          </span>
        ) : (
          PLUS
        )}
        {text.title}
        <span className="text-[13px] font-medium opacity-70 tabular-nums">
          {profiles.length}/{cap}
        </span>
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={text.add}
        title={text.add}
        disabled={full}
        onClick={() => show("new")}
        className={cx(
          "grid size-12 shrink-0 place-items-center rounded-full bg-sun text-[22px] leading-none text-[#14342a] transition-[scale,opacity] duration-300 hover:opacity-85 active:scale-95 disabled:opacity-40",
          FOCUS,
        )}
      >
        <span aria-hidden>+</span>
      </button>
      <Drawer
        open={open}
        onClose={close}
        closeLabel={text.cancel}
        title={view === "list" ? text.title : editing ? editing.firstName : text.add}
        description={capLine}
      >
        {view === "list" ? (
          <div className="flex flex-1 flex-col">
            {profiles.length === 0 ? (
              <div className="flex min-h-40 items-center justify-center rounded-3xl border border-dashed border-foreground/20 p-6 text-center">
                <p className="max-w-[32ch] text-sm text-pretty text-muted-foreground">
                  {text.empty}
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {profiles.map((child) => (
                  <ChildRow
                    key={child.id}
                    child={child}
                    onEdit={() => setView(child)}
                    onRemove={actions.remove}
                  />
                ))}
              </ul>
            )}
            <div className="sticky bottom-0 mt-auto bg-background pt-6 pb-6 sm:pb-8">
              {full ? (
                <FormMessage tone="info">{format(text.capReached, { plan: planName })}</FormMessage>
              ) : (
                <button type="button" onClick={() => setView("new")} className={cx(PILL, "w-full")}>
                  {PLUS}
                  {text.add}
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {editing ? (
              <ChildForm
                key={editing.id}
                action={update}
                child={editing}
                submitLabel={text.save}
                onSaved={back}
              />
            ) : (
              <ChildForm action={actions.create} submitLabel={text.add} onSaved={back} />
            )}
          </>
        )}
      </Drawer>
    </div>
  );
}
