import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { PRINTED_BOOK_STATUSES } from "../../db/schema";
import type { Email } from "../../email/index";
import type { Locale } from "../../i18n/index";

export type PrintedBookStatus = (typeof PRINTED_BOOK_STATUSES)[number];

/** full: paid online before printing. cod: a deposit online, the rest in cash on delivery. */
export type PrintedBookPayment = "full" | "cod";

/** What a Printed Book costs, MAD centimes. */
export interface PrintedBookPrice {
  /** The Plan Version's book price. */
  bookMinor: number;
  /** The Plan's Printed Book discount, in percent, and what it takes off the book price. */
  discountPercent: number;
  discountMinor: number;
  deliveryMinor: number;
  totalMinor: number;
  /** Paid online for cash on delivery: about 30% of the total. */
  depositMinor: number;
  /** Collected in cash on delivery: the rest, in whole dirhams. */
  cashMinor: number;
}

/** A finished Chapter a book may hold. */
export interface BookChapter {
  id: string;
  chapter: number;
  title: string;
}

export interface DeliveryAddress {
  recipient: string;
  phone: string;
  address: string;
  city: string;
}

export interface OrderInput extends DeliveryAddress {
  /** The Chapters in the book: one Story, or several Chapters of its Series. */
  storyIds: string[];
  payment: PrintedBookPayment;
  /** The Parent's UI language: the order's emails speak it. */
  locale: Locale;
}

/** A Printed Book order as the Parent and the Admin see it. */
export interface PrintedBook extends DeliveryAddress {
  id: string;
  accountId: string;
  seriesId: string;
  /** The Chapters in the book, in Series order. Kept if a Story is deleted later. */
  storyIds: string[];
  /** The first Chapter's title. */
  title: string;
  payment: PrintedBookPayment;
  status: PrintedBookStatus;
  locale: Locale;
  price: Omit<PrintedBookPrice, "depositMinor" | "cashMinor">;
  /** What is paid online: the total, or the deposit for cash on delivery. */
  dueOnlineMinor: number;
  /** What was paid online so far: 0 until the payment arrives. */
  paidOnlineMinor: number;
  /** Cash the courier collects on delivery (cash on delivery only). */
  cashDueMinor: number;
  carrier: string | null;
  trackingNumber: string | null;
  cashCollectedAt: Date | null;
  cancelReason: string | null;
  /** Cancelled because the Parent refused the parcel: the deposit is kept. */
  parcelRefused: boolean;
  createdAt: Date;
  statusChangedAt: Date;
}

export type InvalidOrderField = "chapters" | "recipient" | "phone" | "address" | "city";

export type OrderResult =
  { kind: "ordered"; order: PrintedBook } | { kind: "invalid"; field: InvalidOrderField };

/** What an Admin does to an order. Each one moves it to the next status and emails the Parent. */
export type OrderChange =
  /** Paid (or its deposit paid) → Printing. */
  | { to: "printing" }
  /** Printing → Shipped, with the carrier (Amana, CTM…) and tracking number. */
  | { to: "shipped"; carrier: string; trackingNumber: string }
  /** Shipped → Delivered, for a book paid in full. */
  | { to: "delivered" }
  /** Shipped → Delivered for cash on delivery: the courier collected the rest. */
  | { to: "cash-collected" }
  /**
   * Any open order → Cancelled, with a reason. `parcelRefused` (cash on delivery, shipped): the
   * Parent refused the parcel, so the deposit is kept.
   */
  | { to: "cancelled"; reason: string; parcelRefused?: boolean };

export type MoveResult =
  /** `refundDueMinor`: money paid online to give back by hand (0 when none, or the deposit is kept). */
  | { kind: "done"; before: PrintedBookStatus; order: PrintedBook; refundDueMinor: number }
  | { kind: "not-found" }
  /** The change doesn't follow from the order's status. */
  | { kind: "wrong-status"; status: PrintedBookStatus }
  | { kind: "tracking-required" }
  | { kind: "reason-required" }
  /** Delivered needs Cash collected for cash on delivery; Cash collected is only for it. */
  | { kind: "cash-on-delivery" }
  | { kind: "not-cash-on-delivery" };

/** Runs in the transaction that moves the order, e.g. the Admin's audit entry. */
export type AlsoApply = (
  tx: Database,
  moved: { before: PrintedBookStatus; order: PrintedBook },
) => Promise<void>;

export interface PrintingDependencies {
  db: Database;
  clock: Clock;
  email: Email;
  /** Public origin of the app, for links in emails. */
  appUrl: string;
  /** Delivery fee, MAD centimes. Default PRINTED_BOOK_DELIVERY_MINOR. */
  deliveryMinor?: number;
}

export interface Printing {
  /** What a Printed Book costs this Account now: its Plan's price and discount, plus delivery. */
  price(accountId: string): Promise<PrintedBookPrice>;
  /**
   * The Chapters this Story's Series offers for a book: its finished Chapters, in order, with the
   * Story itself first chosen. Null when the Story is not the Account's.
   */
  chapters(accountId: string, storyId: string): Promise<BookChapter[] | null>;
  /** Records the order, priced now, pending payment. Paying it is Commerce's `buyPrintedBook`. */
  order(accountId: string, input: OrderInput): Promise<OrderResult>;
  /** One order of this Account, or null when it is not theirs. */
  of(accountId: string, orderId: string): Promise<PrintedBook | null>;
  /** The Account's orders, newest first. */
  ofAccount(accountId: string): Promise<PrintedBook[]>;
  /** Any order (Admins and payments). */
  find(orderId: string): Promise<PrintedBook | null>;
  /**
   * The online payment arrived: Pending payment → Paid, or Deposit paid (cash on delivery). False
   * when the order is not pending payment any more (cancelled, or paid by another checkout).
   */
  markPaid(orderId: string, reference: string): Promise<boolean>;
  /** Emails the Parent the order's current status. */
  emailStatus(orderId: string): Promise<void>;
  /** The Admin's orders list, newest first, optionally of one status. */
  list(status?: PrintedBookStatus): Promise<PrintedBook[]>;
  /**
   * An Admin's change, with its audit entry (`alsoApply`) in the same transaction; the Parent is
   * emailed once it is kept.
   */
  move(orderId: string, change: OrderChange, alsoApply: AlsoApply): Promise<MoveResult>;
  /** How many orders are in each status now. */
  countsByStatus(): Promise<Record<PrintedBookStatus, number>>;
}
