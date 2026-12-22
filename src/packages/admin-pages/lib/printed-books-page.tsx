"use client";

import {
  PRINTED_BOOK_STATUSES,
  type PrintedBook,
  type PrintedBookStatus,
} from "../../printing/index";
import { cx } from "../../ui/index";
import { ActionForm, type AdminAction } from "./action-form";
import { AdminFrame } from "./admin-frame";
import { FOCUS, INPUT, LABEL, mad, STATUS_LABELS, TABLE, when } from "./styles";

/** One action moving an order on; the form carries `orderId`, `to` and the change's fields. */
export type PrintedBookActions = { move: AdminAction };

const OPEN: readonly PrintedBookStatus[] = [
  "pending-payment",
  "paid",
  "deposit-paid",
  "printing",
  "shipped",
];

function Hidden({ order, to }: { order: PrintedBook; to: string }) {
  return (
    <>
      <input type="hidden" name="orderId" value={order.id} />
      <input type="hidden" name="to" value={to} />
    </>
  );
}

/** The next steps for an order in its status, as forms. */
function NextSteps({ order, move }: { order: PrintedBook; move: AdminAction }) {
  const { status, payment } = order;
  return (
    <div className="space-y-3">
      {(status === "paid" || status === "deposit-paid") && (
        <ActionForm action={move} submit="Start printing">
          <Hidden order={order} to="printing" />
        </ActionForm>
      )}
      {status === "printing" && (
        <ActionForm action={move} submit="Mark shipped">
          <Hidden order={order} to="shipped" />
          <label className="block">
            <span className={LABEL}>Carrier (Amana, CTM…)</span>
            <input name="carrier" required className={INPUT} />
          </label>
          <label className="block">
            <span className={LABEL}>Tracking number</span>
            <input name="trackingNumber" required className={INPUT} />
          </label>
        </ActionForm>
      )}
      {status === "shipped" && payment === "full" && (
        <ActionForm action={move} submit="Mark delivered">
          <Hidden order={order} to="delivered" />
        </ActionForm>
      )}
      {status === "shipped" && payment === "cod" && (
        <ActionForm
          action={move}
          submit={`Cash collected (${mad(order.cashDueMinor)})`}
          confirm={`The courier collected ${mad(order.cashDueMinor)} for ${order.id}?`}
        >
          <Hidden order={order} to="cash-collected" />
        </ActionForm>
      )}
      {OPEN.includes(status) && (
        <details>
          <summary className="cursor-pointer text-[13px] text-muted-foreground">Cancel…</summary>
          <ActionForm action={move} submit="Cancel the order" danger className="mt-2">
            <Hidden order={order} to="cancelled" />
            <label className="block">
              <span className={LABEL}>Reason (emailed to the Parent)</span>
              <input name="reason" required className={INPUT} />
            </label>
            {status === "shipped" && payment === "cod" && (
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" name="parcelRefused" /> Parcel refused: keep the deposit
              </label>
            )}
          </ActionForm>
        </details>
      )}
    </div>
  );
}

/** The Printed Book orders: filter by status, move each one on. */
export function AdminPrintedBooksPage({
  orders,
  status,
  counts,
  actions,
}: {
  orders: PrintedBook[];
  status: PrintedBookStatus | null;
  counts: Record<PrintedBookStatus, number>;
  actions: PrintedBookActions;
}) {
  const filters = [null, ...PRINTED_BOOK_STATUSES] as const;
  return (
    <AdminFrame
      area="/admin/printed-books"
      title="Printed Books"
      lead="Print, ship (carrier and tracking), deliver. For cash on delivery, mark Cash collected; a refused parcel keeps its deposit. Each step emails the Parent."
    >
      <nav aria-label="Status" className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <a
            key={filter ?? "all"}
            href={filter ? `/admin/printed-books?status=${filter}` : "/admin/printed-books"}
            aria-current={filter === status ? "page" : undefined}
            className={cx(
              "inline-flex h-9 items-center rounded-full px-4 text-[14px]",
              filter === status ? "bg-foreground text-background" : "border border-foreground/12",
              FOCUS,
            )}
          >
            {filter ? `${STATUS_LABELS[filter]} (${counts[filter]})` : "All"}
          </a>
        ))}
      </nav>
      <table className={TABLE}>
        <thead>
          <tr>
            <th>Order</th>
            <th>Book</th>
            <th>Deliver to</th>
            <th>Price</th>
            <th>Status</th>
            <th>Next</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="align-top">
              <td>
                <span className="font-mono">{order.id}</span>
                <br />
                <span className="text-muted-foreground">{when(order.createdAt)}</span>
                <br />
                <a className="underline" href={`/admin/accounts?id=${order.accountId}`}>
                  {order.accountId.slice(0, 8)}
                </a>
              </td>
              <td>
                <bdi>{order.title}</bdi>
                <br />
                <span className="text-muted-foreground">
                  {order.storyIds.length} Chapter{order.storyIds.length > 1 ? "s" : ""}
                </span>
              </td>
              <td>
                {order.recipient}
                <br />
                <bdi dir="ltr">{order.phone}</bdi>
                <br />
                <bdi>
                  {order.address}, {order.city}
                </bdi>
              </td>
              <td className="tabular-nums">
                {mad(order.price.totalMinor)}
                {order.price.discountPercent > 0 && ` (−${order.price.discountPercent}%)`}
                <br />
                <span className="text-muted-foreground">
                  {order.payment === "cod"
                    ? `COD: ${mad(order.paidOnlineMinor)} online, ${mad(order.cashDueMinor)} cash`
                    : `Online: ${mad(order.paidOnlineMinor)}`}
                </span>
              </td>
              <td>
                {STATUS_LABELS[order.status]}
                {order.carrier && (
                  <>
                    <br />
                    <span className="text-muted-foreground">
                      {order.carrier} {order.trackingNumber}
                    </span>
                  </>
                )}
                {order.cashCollectedAt && (
                  <>
                    <br />
                    <span className="text-muted-foreground">
                      Cash collected {when(order.cashCollectedAt)}
                    </span>
                  </>
                )}
                {order.cancelReason && (
                  <>
                    <br />
                    <span className="text-muted-foreground">
                      {order.parcelRefused ? "Parcel refused, deposit kept: " : ""}
                      {order.cancelReason}
                    </span>
                  </>
                )}
              </td>
              <td className="min-w-[240px]">
                <NextSteps order={order} move={actions.move} />
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={6} className="text-muted-foreground">
                No order.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </AdminFrame>
  );
}
