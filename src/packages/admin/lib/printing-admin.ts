// The Printed Book orders area: the orders list and moving an order through its statuses, each
// change audited in the same transaction (a cancellation with its reason). The Parent is emailed
// by printing once the change is kept.
import type { Clock } from "../../clock/index";
import type { AdminIdentity } from "../../identity/accounts";
import type {
  MoveResult,
  OrderChange,
  PrintedBook,
  PrintedBookStatus,
  Printing,
} from "../../printing/index";
import { createAuditLog } from "./audit";

export interface PrintingAdmin {
  /** Printed Book orders, newest first, optionally of one status. */
  printedBooks(status?: PrintedBookStatus): Promise<PrintedBook[]>;
  printedBook(orderId: string): Promise<PrintedBook | null>;
  /** How many orders are in each status now. */
  printedBookCounts(): Promise<Record<PrintedBookStatus, number>>;
  /**
   * Moves an order on: Printing, Shipped (carrier and tracking), Delivered, Cash collected (cash
   * on delivery) or Cancelled with a reason (a refused parcel keeps the deposit). Audited.
   */
  movePrintedBook(actor: AdminIdentity, orderId: string, change: OrderChange): Promise<MoveResult>;
}

export const printedBookTarget = (orderId: string) => `printed-book:${orderId}`;

export function createPrintingAdmin(printing: Printing, clock: Clock): PrintingAdmin {
  return {
    printedBooks: (status) => printing.list(status),
    printedBook: (orderId) => printing.find(orderId),
    printedBookCounts: () => printing.countsByStatus(),

    movePrintedBook: (actor, orderId, change) =>
      printing.move(orderId, change, async (tx, { before, order }) => {
        const { to, ...details } = change;
        await createAuditLog({ db: tx, clock }).record(actor, {
          action: `printed-book.${to}`,
          target: printedBookTarget(orderId),
          before: { status: before },
          after: { status: order.status, ...details },
          reason: change.to === "cancelled" ? change.reason.trim() : undefined,
        });
      }),
  };
}
