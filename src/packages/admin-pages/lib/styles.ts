import type { PrintedBookStatus } from "../../printing/index";
import { cx } from "../../ui/index";

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const INPUT = cx(
  "h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-[14px] outline-none focus:border-ring",
  FOCUS,
);

export const BUTTON = cx(
  "inline-flex h-10 items-center justify-center rounded-full bg-forest px-5 text-[14px] font-medium whitespace-nowrap text-[#f8f4ec] transition-opacity hover:opacity-85 disabled:opacity-50 dark:bg-sun dark:text-[#14342a]",
  FOCUS,
);

export const QUIET = cx(
  "inline-flex h-10 items-center justify-center rounded-full border border-foreground/15 px-5 text-[14px] font-medium whitespace-nowrap hover:bg-muted",
  FOCUS,
);

export const DANGER = cx(
  "inline-flex h-10 items-center justify-center rounded-full bg-coral px-5 text-[14px] font-medium whitespace-nowrap text-white hover:opacity-85 disabled:opacity-50",
  FOCUS,
);

export const CARD = "rounded-3xl border border-foreground/10 p-6";
export const H2 = "text-[20px] font-medium tracking-[-0.02em]";
export const LABEL = "block text-[13px] font-medium text-muted-foreground";
export const TABLE =
  "w-full text-start text-[14px] [&_td]:py-2 [&_td]:pe-4 [&_th]:pb-2 [&_th]:pe-4 [&_th]:text-start [&_th]:font-medium [&_th]:text-muted-foreground";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Casablanca",
});
export const when = (date: Date | null) => (date ? dateTime.format(date) : "—");
export const mad = (minor: number) => `${(minor / 100).toFixed(2)} MAD`;

/** Printed Book statuses as the admin panel names them. */
export const STATUS_LABELS: Record<PrintedBookStatus, string> = {
  // Not "Pending payment": that is a bank transfer awaiting an Admin (GLOSSARY.md).
  "pending-payment": "Awaiting payment",
  paid: "Paid",
  "deposit-paid": "Deposit paid (COD)",
  printing: "Printing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
