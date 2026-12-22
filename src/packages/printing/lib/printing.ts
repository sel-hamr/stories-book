// Printed Book orders: priced from the Plan, paid online (in full, or a deposit for cash on
// delivery), then moved by an Admin through Printing, Shipped and Delivered, or Cancelled with a
// reason. Every status change after the order emails the Parent.
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { createBilling } from "../../billing/index";
import { PRINTED_BOOK_STATUSES, printedBook, story } from "../../db/schema";
import { emailStatus } from "./emails";
import { cleanAddress, orderNumber, orderOf } from "./orders";
import { PRINTED_BOOK_DELIVERY_MINOR, priceOf } from "./pricing";
import type {
  MoveResult,
  OrderChange,
  PrintedBook,
  PrintedBookStatus,
  Printing,
  PrintingDependencies,
} from "./types";

type Row = typeof printedBook.$inferSelect;
type Update = Partial<typeof printedBook.$inferInsert>;

/** Where each change may start from. */
const FROM: Record<OrderChange["to"], readonly PrintedBookStatus[]> = {
  printing: ["paid", "deposit-paid"],
  shipped: ["printing"],
  delivered: ["shipped"],
  "cash-collected": ["shipped"],
  cancelled: ["pending-payment", "paid", "deposit-paid", "printing", "shipped"],
};

export function createPrinting(deps: PrintingDependencies): Printing {
  const { db, clock } = deps;
  const deliveryMinor = deps.deliveryMinor ?? PRINTED_BOOK_DELIVERY_MINOR;
  const billing = createBilling({ db, clock });

  async function price(accountId: string) {
    const { bookMinor, discountPercent } = await billing.printedBookPrice(accountId);
    return priceOf(bookMinor, discountPercent, deliveryMinor);
  }

  async function chapters(accountId: string, storyId: string) {
    const [chosen] = await db
      .select({ seriesId: story.seriesId })
      .from(story)
      .where(and(eq(story.id, storyId), eq(story.accountId, accountId)));
    if (!chosen) return null;
    const rows = await db
      .select({ id: story.id, chapter: story.chapter, title: story.title })
      .from(story)
      .where(and(eq(story.seriesId, chosen.seriesId), eq(story.status, "ready")))
      .orderBy(asc(story.chapter));
    return rows.map((row) => ({ ...row, title: row.title ?? "" }));
  }

  async function find(orderId: string): Promise<PrintedBook | null> {
    const [row] = await db.select().from(printedBook).where(eq(printedBook.id, orderId));
    return row ? orderOf(row) : null;
  }

  /** The update a change makes, or why it can't be made. */
  function changeOf(row: Row, change: OrderChange): Update | Exclude<MoveResult, { kind: "done" }> {
    if (!FROM[change.to].includes(row.status)) return { kind: "wrong-status", status: row.status };
    switch (change.to) {
      case "printing":
        return { status: "printing" };
      case "shipped": {
        const carrier = (change.carrier ?? "").trim();
        const trackingNumber = (change.trackingNumber ?? "").trim();
        if (!carrier || !trackingNumber) return { kind: "tracking-required" };
        return { status: "shipped", carrier, trackingNumber };
      }
      case "delivered":
        return row.payment === "cod" ? { kind: "cash-on-delivery" } : { status: "delivered" };
      case "cash-collected":
        return row.payment === "cod"
          ? { status: "delivered", cashCollectedAt: clock.now() }
          : { kind: "not-cash-on-delivery" };
      case "cancelled": {
        const reason = (change.reason ?? "").trim();
        if (!reason) return { kind: "reason-required" };
        const refused = change.parcelRefused === true;
        if (refused && row.payment !== "cod") return { kind: "not-cash-on-delivery" };
        if (refused && row.status !== "shipped")
          return { kind: "wrong-status", status: row.status };
        return { status: "cancelled", cancelReason: reason, parcelRefused: refused };
      }
    }
  }

  return {
    price,
    chapters,
    find,

    async order(accountId, input) {
      const offered = (await chapters(accountId, input.storyIds[0] ?? "")) ?? [];
      const wanted = new Set(input.storyIds);
      const included = offered.filter((chapter) => wanted.has(chapter.id));
      if (included.length === 0 || included.length !== wanted.size) {
        return { kind: "invalid", field: "chapters" };
      }
      const cleaned = cleanAddress(input);
      if (cleaned.kind === "invalid") return cleaned;
      const [first] = included;
      const [{ seriesId } = { seriesId: "" }] = await db
        .select({ seriesId: story.seriesId })
        .from(story)
        .where(eq(story.id, first?.id ?? ""));
      const cost = await price(accountId);
      const now = clock.now();
      const [row] = await db
        .insert(printedBook)
        .values({
          id: orderNumber(),
          accountId,
          seriesId,
          storyIds: included.map((chapter) => chapter.id),
          title: first?.title ?? "",
          payment: input.payment === "cod" ? "cod" : "full",
          status: "pending-payment",
          locale: input.locale,
          bookMinor: cost.bookMinor,
          discountPercent: cost.discountPercent,
          deliveryMinor: cost.deliveryMinor,
          totalMinor: cost.totalMinor,
          dueOnlineMinor: input.payment === "cod" ? cost.depositMinor : cost.totalMinor,
          ...cleaned.address,
          createdAt: now,
          statusChangedAt: now,
        })
        .returning();
      if (!row) throw new Error("The order was not recorded");
      return { kind: "ordered", order: orderOf(row) };
    },

    async of(accountId, orderId) {
      const order = await find(orderId);
      return order?.accountId === accountId ? order : null;
    },

    async ofAccount(accountId) {
      const rows = await db
        .select()
        .from(printedBook)
        .where(eq(printedBook.accountId, accountId))
        .orderBy(desc(printedBook.createdAt), desc(printedBook.id));
      return rows.map(orderOf);
    },

    async markPaid(orderId, reference) {
      const [row] = await db.select().from(printedBook).where(eq(printedBook.id, orderId));
      if (!row) return false;
      const paid = await db
        .update(printedBook)
        .set({
          status: row.payment === "cod" ? "deposit-paid" : "paid",
          paidReference: reference,
          statusChangedAt: clock.now(),
        })
        .where(and(eq(printedBook.id, orderId), eq(printedBook.status, "pending-payment")))
        .returning({ id: printedBook.id });
      return paid.length > 0;
    },

    async emailStatus(orderId) {
      const order = await find(orderId);
      if (order) await emailStatus(deps, order);
    },

    async list(status) {
      const rows = await db
        .select()
        .from(printedBook)
        .where(status ? eq(printedBook.status, status) : undefined)
        .orderBy(desc(printedBook.createdAt), desc(printedBook.id));
      return rows.map(orderOf);
    },

    async move(orderId, change, alsoApply) {
      const result = await db.transaction(async (tx): Promise<MoveResult> => {
        const [row] = await tx
          .select()
          .from(printedBook)
          .where(eq(printedBook.id, orderId))
          .for("update");
        if (!row) return { kind: "not-found" };
        const update = changeOf(row, change);
        if ("kind" in update) return update;
        const [moved] = await tx
          .update(printedBook)
          .set({ ...update, statusChangedAt: clock.now() })
          .where(eq(printedBook.id, orderId))
          .returning();
        if (!moved) return { kind: "not-found" };
        const order = orderOf(moved);
        await alsoApply?.(tx, { before: row.status, order });
        const refundDueMinor =
          order.status === "cancelled" && !order.parcelRefused ? order.paidOnlineMinor : 0;
        return { kind: "done", before: row.status, order, refundDueMinor };
      });
      // The email goes once the change is kept.
      if (result.kind === "done") await emailStatus(deps, result.order);
      return result;
    },

    async countsByStatus() {
      const rows = await db
        .select({ status: printedBook.status, orders: count() })
        .from(printedBook)
        .where(inArray(printedBook.status, [...PRINTED_BOOK_STATUSES]))
        .groupBy(printedBook.status);
      const counts = Object.fromEntries(PRINTED_BOOK_STATUSES.map((status) => [status, 0]));
      for (const row of rows) counts[row.status] = Number(row.orders);
      return counts as Record<PrintedBookStatus, number>;
    },
  };
}
