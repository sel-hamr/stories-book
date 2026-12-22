"use client";

import { type ReactNode, useActionState } from "react";
import { cx } from "../../ui/index";
import { BUTTON, DANGER } from "./styles";

/** What an admin server action answers: a confirmation or why it was refused. */
export type ActionState = { ok?: string; error?: string };
export type AdminAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

/** A form posting to an admin action, showing its answer under the button. */
export function ActionForm({
  action,
  submit,
  children,
  danger = false,
  confirm,
  className,
}: {
  action: AdminAction;
  submit: string;
  children?: ReactNode;
  danger?: boolean;
  /** Asked before submitting. */
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
      className={cx("space-y-3", className)}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={danger ? DANGER : BUTTON}
        >
          {submit}
        </button>
        <output aria-live="polite" className="text-[13px]">
          {state.error && <span className="text-coral">{state.error}</span>}
          {state.ok && <span className="text-muted-foreground">{state.ok}</span>}
        </output>
      </div>
    </form>
  );
}
