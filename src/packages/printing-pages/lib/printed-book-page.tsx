"use client";

import { useActionState } from "react";
import { AccountFrame } from "../../account-pages/shell";
import { useLocale, useMessages } from "../../i18n/client";
import { format, formatMoney } from "../../i18n/index";
import type { PaymentMethod } from "../../payments/index";
import type { PrintedBook } from "../../printing/index";
import type { OrderState } from "./order-page";
import { PaymentChoice } from "./payment-choice";
import { PRIMARY, ROW, SECONDARY } from "./styles";

/** One Printed Book order of the Parent: its status, tracking, price and, while unpaid, Pay. */
export function PrintedBookPage({
  order,
  methods,
  pay,
  admin,
}: {
  order: PrintedBook;
  methods: PaymentMethod[];
  /** Starts the online payment with the chosen method, or says why it can't. */
  pay: (state: OrderState, formData: FormData) => Promise<OrderState>;
  admin?: boolean;
}) {
  const text = useMessages().printing;
  const { locale } = useLocale();
  const money = (minor: number) => formatMoney(minor, locale);
  const [state, payAction, busy] = useActionState(pay, {});
  return (
    <AccountFrame
      admin={admin}
      title={format(text.orderNumber, { order: order.id })}
      lead={<bdi>{order.title}</bdi>}
    >
      <div className="grid gap-12 lg:grid-cols-2">
        <section className="space-y-4">
          <p className="text-[17px]">
            <span className="text-muted-foreground">{text.statusLabel}: </span>
            <span className="font-medium">{text.status[order.status]}</span>
          </p>
          {order.carrier && order.trackingNumber && (
            <p className="text-[15px]">
              {format(text.tracking, { carrier: order.carrier, tracking: order.trackingNumber })}
            </p>
          )}
          {order.cancelReason && (
            <p className="text-[15px] text-muted-foreground">
              {format(text.cancelled, { reason: order.cancelReason })}
            </p>
          )}
          <address className="text-[15px] not-italic text-muted-foreground">
            {order.recipient}
            <br />
            <bdi dir="ltr">{order.phone}</bdi>
            <br />
            {order.address}, {order.city}
          </address>
        </section>
        <section className="space-y-6">
          <dl>
            <div className={ROW}>
              <dt>{text.total}</dt>
              <dd className="font-semibold">{money(order.price.totalMinor)}</dd>
            </div>
            <div className={ROW}>
              <dt>{text.paidOnline}</dt>
              <dd>{money(order.paidOnlineMinor)}</dd>
            </div>
            {order.payment === "cod" && (
              <div className={ROW}>
                <dt>{text.cashOnDelivery}</dt>
                <dd>{money(order.cashDueMinor)}</dd>
              </div>
            )}
          </dl>
          {order.status === "pending-payment" && (
            <form action={payAction} className="space-y-4">
              <PaymentChoice methods={methods} />
              {state.error && (
                <p role="alert" className="rounded-2xl bg-coral/12 px-4 py-3 text-[14px]">
                  {text.errors[state.error]}
                </p>
              )}
              <button type="submit" disabled={busy} aria-busy={busy} className={PRIMARY}>
                {format(text.payNow, { amount: money(order.dueOnlineMinor) })}
              </button>
            </form>
          )}
          <a href="/account" className={SECONDARY}>
            {text.back}
          </a>
        </section>
      </div>
    </AccountFrame>
  );
}

/** The Parent's Printed Books on the Account page, newest first. */
export function PrintedBooksList({ orders }: { orders: PrintedBook[] }) {
  const text = useMessages().printing;
  const { locale } = useLocale();
  return (
    <section aria-labelledby="printed-books-title" className="space-y-4">
      <h2 id="printed-books-title" className="text-[22px] font-medium tracking-[-0.02em]">
        {text.ordersTitle}
      </h2>
      {orders.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">{text.ordersEmpty}</p>
      ) : (
        <ul className="space-y-1 text-[14px]">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap gap-x-3">
              <a
                href={`/account/printed-books/${encodeURIComponent(order.id)}`}
                className="font-medium underline underline-offset-4"
              >
                <bdi>{order.id}</bdi>
              </a>
              <bdi>{order.title}</bdi>
              <span>{formatMoney(order.price.totalMinor, locale)}</span>
              <span className="text-muted-foreground">{text.status[order.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
