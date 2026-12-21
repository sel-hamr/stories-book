"use client";

import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { DayPicker, type DropdownProps } from "react-day-picker";
import { cx } from "./cx";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const NAV_BUTTON = cx(
  "grid size-8 place-items-center rounded-full transition-colors duration-200 hover:bg-muted disabled:opacity-30",
  FOCUS,
);

function Chevron({ orientation }: { orientation?: "left" | "right" | "up" | "down" }) {
  const turn = { left: "rotate-180", right: "", up: "-rotate-90", down: "rotate-90" }[
    orientation ?? "right"
  ];
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx("size-4 rtl:-scale-x-100", turn)}
    >
      <path d="M6 3.5l4.5 4.5L6 12.5" />
    </svg>
  );
}

/** A native select dressed as a pill, so the month and year lists stay accessible. */
function Dropdown({ options, className, ...props }: DropdownProps) {
  const label = options?.find((option) => option.value === Number(props.value))?.label;
  return (
    <span className="relative inline-flex">
      <select
        {...props}
        className={cx(
          "absolute inset-0 cursor-pointer opacity-0",
          className,
          "focus-visible:opacity-0",
        )}
      >
        {options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none flex h-8 items-center gap-1 rounded-full bg-muted ps-3 pe-2 text-[14px] font-medium [:has(>select:focus-visible)>&]:outline-2 [:has(>select:focus-visible)>&]:outline-ring"
      >
        {label}
        <Chevron orientation="down" />
      </span>
    </span>
  );
}

/** A month grid in the shadcn style, built on react-day-picker. */
export function Calendar({ classNames, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays
      classNames={{
        root: "relative w-fit",
        months: "relative flex flex-col",
        month: "space-y-3",
        nav: "absolute end-0 top-0 flex gap-1",
        button_previous: NAV_BUTTON,
        button_next: NAV_BUTTON,
        month_caption: "flex h-8 items-center pe-20",
        caption_label: "text-[15px] font-medium",
        dropdowns: "flex gap-1.5",
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "w-10 text-[12px] font-normal text-muted-foreground",
        week: "mt-1 flex",
        day: "size-10 p-0 text-center text-[14px]",
        day_button: cx(
          "size-10 rounded-full tabular-nums transition-colors duration-200 hover:bg-muted",
          FOCUS,
        ),
        selected:
          "[&>button]:bg-forest [&>button]:text-[#f8f4ec] [&>button]:hover:bg-forest dark:[&>button]:bg-sun dark:[&>button]:text-[#14342a]",
        today: "[&>button]:font-semibold [&>button]:text-coral",
        outside: "text-muted-foreground/50",
        disabled: "pointer-events-none text-muted-foreground/30",
        hidden: "invisible",
        ...classNames,
      }}
      components={{ Chevron, Dropdown }}
      {...props}
    />
  );
}

interface DatePickerProps extends Omit<ComponentProps<typeof DayPicker>, "mode" | "selected"> {
  name: string;
  /** ISO date, `YYYY-MM-DD`. */
  defaultValue?: string;
  placeholder: string;
  /** Formats the chosen date on the button. */
  display: (date: Date) => string;
  required?: boolean;
}

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const fromIso = (iso?: string) => {
  if (!iso) return undefined;
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
};

/** A button that opens a Calendar in a popover, like shadcn's Date Picker. Posts `name` as ISO. */
export function DatePicker({
  name,
  defaultValue,
  placeholder,
  display,
  required,
  className,
  "aria-labelledby": labelledBy,
  ...calendar
}: DatePickerProps) {
  const [date, setDate] = useState(() => fromIso(defaultValue));
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const valueId = useId();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    root.current?.addEventListener("keydown", escape);
    const element = root.current;
    return () => {
      document.removeEventListener("pointerdown", outside);
      element?.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <input
        name={name}
        value={date ? toIso(date) : ""}
        required={required}
        onChange={() => {}}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0"
      />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={labelledBy ? `${labelledBy} ${valueId}` : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx(
          "flex items-center justify-between gap-3 text-start",
          !date && "text-muted-foreground",
          className,
        )}
      >
        <span id={valueId}>{date ? display(date) : placeholder}</span>
        <svg
          viewBox="0 0 16 16"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="size-4 shrink-0 opacity-60"
        >
          <rect x="2" y="3" width="12" height="11" rx="2.5" />
          <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div
          role="dialog"
          className="absolute start-0 top-full z-10 mt-2 rounded-3xl border border-foreground/10 bg-background p-4 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.35)]"
        >
          <Calendar
            {...calendar}
            mode="single"
            selected={date}
            defaultMonth={date}
            autoFocus
            onSelect={(next: Date | undefined) => {
              setDate(next);
              if (next) setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
