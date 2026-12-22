import { and, asc, desc, eq, isNotNull, isNull, lte } from "drizzle-orm";
import { createSubscriptions } from "../../billing/index";
import { type Clock, DAY_MS } from "../../clock/index";
import type { Database } from "../../db/index";
import { paymentCheckout, paymentTransfer } from "../../db/schema";
import type { Locale } from "../../i18n/index";
import type { Storage } from "../../storage/index";
import type { Checkouts, Transaction } from "./checkouts";
import type { PaymentEmails } from "./emails";
import { type CheckoutItem, parseItem } from "./items";
import { sniffReceipt } from "./receipt-file";

/** Days after an Admin's decision when a receipt file is deleted; the reference and amount stay. */
export const RECEIPT_RETENTION_DAYS = 90;
/** Largest receipt a Parent can upload. */
export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;

export type TransferStatus = "awaiting-receipt" | "in-review" | "validated" | "rejected";

/** A bank transfer as the Parent and the Admin see it. */
export interface Transfer {
  reference: string;
  accountId: string;
  /** What it buys, or null for an item this app no longer sells. */
  purchase: CheckoutItem | null;
  amountMinor: number;
  locale: Locale;
  createdAt: Date;
  status: TransferStatus;
  /** What the Parent says they sent, if they said. */
  declaredAmountMinor: number | null;
  declaredPaidOn: string | null;
  submittedAt: Date | null;
  decidedAt: Date | null;
  rejectionReason: string | null;
  /** The receipt's type while its file is kept, else null. */
  receiptType: string | null;
}

export interface ReceiptUpload {
  file: Uint8Array;
  /** Optional: the amount the Parent sent, in MAD as they typed it ("99", "99.50", "99,5"). */
  amount?: string | null;
  /** Optional: the day they sent it, `YYYY-MM-DD`. */
  paidOn?: string | null;
}

export type SubmitResult =
  | { kind: "submitted" }
  | { kind: "not-found" }
  | { kind: "already-decided" }
  | { kind: "invalid-file" }
  | { kind: "too-large" }
  | { kind: "invalid-details" };

export type DecideResult =
  | { kind: "done" }
  | { kind: "not-found" }
  | { kind: "already-decided" }
  | { kind: "no-receipt" }
  | { kind: "reason-required" }
  | { kind: "already-subscribed" }
  /** A Printed Book order cancelled (or paid another way) since: reject it and refund. */
  | { kind: "order-closed" };

/** Runs in the transaction that records the decision, e.g. the Admin's audit entry. */
export type AlsoApply = (tx: Transaction) => Promise<void>;

/** Bank transfers: the Parent's receipt, the Admin's Pending payments queue, receipt purge. */
export interface Transfers {
  /** One transfer of this Account, or null when it is not theirs. */
  of(accountId: string, reference: string): Promise<Transfer | null>;
  /** The Account's latest transfers, newest first. */
  ofAccount(accountId: string, limit?: number): Promise<Transfer[]>;
  /** Stores the receipt (screenshot or PDF), replacing an earlier one, until an Admin decides. */
  submitReceipt(accountId: string, reference: string, upload: ReceiptUpload): Promise<SubmitResult>;
  /** The Pending payments queue: receipts awaiting a decision, oldest first. */
  pending(): Promise<Transfer[]>;
  /** A receipt file, for Admins only. Null once deleted. */
  receipt(reference: string): Promise<{ data: Uint8Array; contentType: string } | null>;
  /**
   * The money arrived: the purchase is granted now, the Parent emailed. Refused (already-subscribed)
   * for Pro when the Account has a card Subscription since, and (order-closed) for a Printed Book
   * order that no longer awaits payment: refund it instead.
   */
  validate(reference: string, alsoApply?: AlsoApply): Promise<DecideResult>;
  /** The money did not arrive: nothing is granted, the Parent emailed the reason. */
  reject(reference: string, reason: string, alsoApply?: AlsoApply): Promise<DecideResult>;
  /** Deletes the receipt files of transfers decided 90 days ago or more. Returns how many. */
  purgeReceipts(): Promise<number>;
  /** Deletes every receipt file of an Account that is being deleted; the rows stay. */
  purgeAccount(accountId: string): Promise<void>;
}

export function createTransfers(deps: {
  db: Database;
  clock: Clock;
  storage: Storage;
  checkouts: Checkouts;
  emails: PaymentEmails;
  /** Whether a Printed Book order still awaits its payment. */
  orderAwaitsPayment: (orderId: string) => Promise<boolean>;
}): Transfers {
  const { db, clock, storage, checkouts, emails, orderAwaitsPayment } = deps;
  const subscriptions = createSubscriptions({ db, clock });
  // Each upload has its own key, so a late one never replaces the file an Admin judged.
  const receiptKey = (reference: string) => `receipts/${reference}/${clock.now().getTime()}`;

  const select = () =>
    db
      .select({ checkout: paymentCheckout, transfer: paymentTransfer })
      .from(paymentTransfer)
      .innerJoin(paymentCheckout, eq(paymentCheckout.reference, paymentTransfer.reference));

  type Row = Awaited<ReturnType<typeof select>>[number];

  function view({ checkout, transfer }: Row): Transfer {
    const status: TransferStatus =
      checkout.status === "paid"
        ? "validated"
        : checkout.status === "failed"
          ? "rejected"
          : transfer.submittedAt
            ? "in-review"
            : "awaiting-receipt";
    return {
      reference: checkout.reference,
      accountId: checkout.accountId,
      purchase: parseItem(checkout.item),
      amountMinor: checkout.amountMinor,
      locale: checkout.locale,
      createdAt: checkout.createdAt,
      status,
      declaredAmountMinor: transfer.declaredAmountMinor,
      declaredPaidOn: transfer.declaredPaidOn,
      submittedAt: transfer.submittedAt,
      decidedAt: transfer.decidedAt,
      rejectionReason: transfer.rejectionReason,
      receiptType: transfer.receiptKey && !transfer.receiptDeletedAt ? transfer.receiptType : null,
    };
  }

  async function find(reference: string): Promise<Transfer | null> {
    const [row] = await select().where(eq(paymentTransfer.reference, reference));
    return row ? view(row) : null;
  }

  async function decide(
    reference: string,
    outcome: { reason: string } | null,
    alsoApply?: AlsoApply,
  ): Promise<DecideResult> {
    const transfer = await find(reference);
    if (!transfer) return { kind: "not-found" };
    if (transfer.decidedAt || transfer.status === "validated" || transfer.status === "rejected") {
      return { kind: "already-decided" };
    }
    if (!transfer.submittedAt) return { kind: "no-receipt" };
    if (!outcome && transfer.purchase?.kind === "subscription") {
      const current = await subscriptions.of(transfer.accountId);
      if (current && !current.prepaid) return { kind: "already-subscribed" };
    }
    if (!outcome && transfer.purchase?.kind === "printed-book") {
      if (!(await orderAwaitsPayment(transfer.purchase.orderId))) return { kind: "order-closed" };
    }
    const result = await checkouts.record(
      {
        // One decision per transfer: a second one, either way, is a duplicate.
        id: `transfer:${reference}`,
        type: outcome ? "payment.failed" : "payment.succeeded",
        reference,
        amountMinor: transfer.amountMinor,
      },
      {
        method: "transfer",
        async alsoApply(tx) {
          await tx
            .update(paymentTransfer)
            .set({ decidedAt: clock.now(), rejectionReason: outcome?.reason ?? null })
            .where(eq(paymentTransfer.reference, reference));
          await alsoApply?.(tx);
        },
      },
    );
    if (result.kind === "duplicate") return { kind: "already-decided" };
    if (result.kind !== "processed") return { kind: "not-found" };
    const details = { reference, amountMinor: transfer.amountMinor };
    if (outcome) {
      await emails.transferRejected(transfer.accountId, transfer.locale, {
        ...details,
        reason: outcome.reason,
      });
    } else {
      await emails.transferValidated(transfer.accountId, transfer.locale, details);
    }
    return { kind: "done" };
  }

  async function of(accountId: string, reference: string): Promise<Transfer | null> {
    const transfer = await find(reference);
    return transfer?.accountId === accountId ? transfer : null;
  }

  async function deleteReceipt(reference: string, key: string | null): Promise<void> {
    if (key) await storage.delete(key);
    await db
      .update(paymentTransfer)
      .set({ receiptDeletedAt: clock.now() })
      .where(eq(paymentTransfer.reference, reference));
  }

  return {
    of,

    async ofAccount(accountId, limit = 5) {
      const rows = await select()
        .where(eq(paymentCheckout.accountId, accountId))
        .orderBy(desc(paymentCheckout.createdAt))
        .limit(limit);
      return rows.map(view);
    },

    async submitReceipt(accountId, reference, upload) {
      const transfer = await of(accountId, reference);
      if (!transfer) return { kind: "not-found" };
      if (transfer.status !== "awaiting-receipt" && transfer.status !== "in-review") {
        return { kind: "already-decided" };
      }
      if (upload.file.byteLength > RECEIPT_MAX_BYTES) return { kind: "too-large" };
      const contentType = sniffReceipt(upload.file);
      if (!contentType) return { kind: "invalid-file" };
      const amount = centimes(upload.amount);
      const paidOn = upload.paidOn?.trim() || null;
      const validDay = paidOn === null || /^\d{4}-\d{2}-\d{2}$/.test(paidOn);
      if (Number.isNaN(amount) || !validDay) return { kind: "invalid-details" };
      const [previous] = await db
        .select({ key: paymentTransfer.receiptKey })
        .from(paymentTransfer)
        .where(eq(paymentTransfer.reference, reference));
      const key = receiptKey(reference);
      await storage.put(key, upload.file);
      const updated = await db
        .update(paymentTransfer)
        .set({
          receiptKey: key,
          receiptType: contentType,
          declaredAmountMinor: amount,
          declaredPaidOn: paidOn,
          submittedAt: clock.now(),
        })
        .where(and(eq(paymentTransfer.reference, reference), isNull(paymentTransfer.decidedAt)))
        .returning({ reference: paymentTransfer.reference });
      if (updated.length === 0) {
        await storage.delete(key);
        return { kind: "already-decided" };
      }
      if (previous?.key && previous.key !== key) await storage.delete(previous.key);
      return { kind: "submitted" };
    },

    async pending() {
      const rows = await select()
        .where(
          and(
            isNotNull(paymentTransfer.submittedAt),
            isNull(paymentTransfer.decidedAt),
            eq(paymentCheckout.status, "pending"),
          ),
        )
        .orderBy(asc(paymentTransfer.submittedAt));
      return rows.map(view);
    },

    async receipt(reference) {
      const transfer = await find(reference);
      if (!transfer?.receiptType) return null;
      const [row] = await db
        .select({ key: paymentTransfer.receiptKey })
        .from(paymentTransfer)
        .where(eq(paymentTransfer.reference, reference));
      const data = row?.key ? await storage.get(row.key) : null;
      return data ? { data, contentType: transfer.receiptType } : null;
    },

    validate: (reference, alsoApply) => decide(reference, null, alsoApply),

    reject(reference, reason, alsoApply) {
      const given = reason.trim();
      if (!given) return Promise.resolve({ kind: "reason-required" });
      return decide(reference, { reason: given }, alsoApply);
    },

    async purgeReceipts() {
      const before = new Date(clock.now().getTime() - RECEIPT_RETENTION_DAYS * DAY_MS);
      const due = await db
        .select({ reference: paymentTransfer.reference, key: paymentTransfer.receiptKey })
        .from(paymentTransfer)
        .where(
          and(
            lte(paymentTransfer.decidedAt, before),
            isNotNull(paymentTransfer.receiptKey),
            isNull(paymentTransfer.receiptDeletedAt),
          ),
        );
      for (const { reference, key } of due) await deleteReceipt(reference, key);
      return due.length;
    },

    async purgeAccount(accountId) {
      const kept = await db
        .select({ reference: paymentTransfer.reference, key: paymentTransfer.receiptKey })
        .from(paymentTransfer)
        .innerJoin(paymentCheckout, eq(paymentCheckout.reference, paymentTransfer.reference))
        .where(
          and(
            eq(paymentCheckout.accountId, accountId),
            isNotNull(paymentTransfer.receiptKey),
            isNull(paymentTransfer.receiptDeletedAt),
          ),
        );
      for (const { reference, key } of kept) await deleteReceipt(reference, key);
    },
  };
}

/** "99", "99.50" or "99,5" MAD → centimes; null when empty, NaN when not a positive amount. */
function centimes(text: string | null | undefined): number | null {
  const value = (text ?? "").trim().replace(",", ".");
  if (!value) return null;
  const minor = /^\d+(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : Number.NaN;
  return minor > 0 ? minor : Number.NaN;
}
