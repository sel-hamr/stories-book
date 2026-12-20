import type { ReactNode } from "react";
import { useMessages } from "../../i18n/client";
import { cx } from "../../ui/index";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

interface FieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  autoComplete: string;
  minLength?: number;
  defaultValue?: string;
  hint?: string;
}

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  minLength,
  defaultValue,
  hint,
}: FieldProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <label className="block">
      <span className="text-[14px] font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        minLength={minLength}
        defaultValue={defaultValue}
        aria-describedby={hintId}
        // Addresses and passwords are Latin text: keep them left to right, aligned with the label.
        dir={type === "text" ? undefined : "ltr"}
        className="rtl:text-right mt-2 block h-12 w-full rounded-2xl border border-foreground/15 bg-background px-4 text-[16px] text-foreground transition-[border-color,box-shadow] duration-300 outline-none placeholder:text-muted-foreground focus:border-ring focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)]"
      />
      {hint && (
        <span id={hintId} className="mt-1.5 block text-[13px] text-muted-foreground">
          {hint}
        </span>
      )}
    </label>
  );
}

const BUTTON = cx(
  "inline-flex h-12 w-full items-center justify-center gap-3 rounded-full px-6 text-[15px] font-medium whitespace-nowrap transition-[background-color,scale,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60",
  FOCUS,
);

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  const { auth } = useMessages();
  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={busy}
      className={cx(
        BUTTON,
        "bg-forest text-[#f8f4ec] hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
      )}
    >
      {busy ? auth.busy : children}
    </button>
  );
}

export function SecondaryButton({
  onClick,
  busy = false,
  children,
}: {
  onClick: () => void;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-busy={busy}
      className={cx(BUTTON, "border border-foreground/15 bg-background hover:bg-muted")}
    >
      {children}
    </button>
  );
}

/** A form-level message. Errors are announced to screen readers as they appear. */
export function FormMessage({ tone, children }: { tone: "error" | "info"; children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-2xl px-4 py-3 text-[14px] leading-[1.5]",
        tone === "error" ? "bg-coral/12 text-foreground" : "bg-leaf/15 text-foreground",
      )}
    >
      {children}
    </p>
  );
}

export function Divider() {
  const { auth } = useMessages();
  return (
    <div className="my-6 flex items-center gap-4 text-[13px] text-muted-foreground" aria-hidden>
      <span className="h-px flex-1 bg-foreground/12" />
      {auth.or}
      <span className="h-px flex-1 bg-foreground/12" />
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5">
      <path
        fill="#4285F4"
        d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2-1.9 3.2-4.7 3.2-8.2z"
      />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z"
      />
      <path fill="#FBBC05" d="M5.7 14a6.6 6.6 0 0 1 0-4.2V7H2a11 11 0 0 0 0 9.9l3.7-2.9z" />
      <path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.3 9.1 5.4 12 5.4z"
      />
    </svg>
  );
}
