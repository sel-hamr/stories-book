"use client";

import { useState, useTransition } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx } from "../../ui/index";
import { FormMessage } from "./fields";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const BUTTON = cx(
  "inline-flex h-11 items-center justify-center rounded-full px-5 text-[14px] font-semibold transition-colors duration-300 disabled:opacity-60",
  FOCUS,
);
const PRIMARY = cx(
  BUTTON,
  "bg-forest text-[#f8f4ec] hover:bg-forest/85 dark:bg-sun dark:text-[#14342a] dark:hover:bg-sun/85",
);
const SECONDARY = cx(BUTTON, "border border-foreground/15 hover:bg-foreground/5");

/** What the Parent sees of their Plan and what they can buy, prepared by the page. */
export type PaymentMethod = "card" | "youcanpay" | "transfer";

export interface PlanSummary {
  planName: string;
  subscription: {
    paidUntil: Date;
    amountMinor: number;
    cancelAtPeriodEnd: boolean;
    graceEndsAt: Date | null;
    period: "monthly" | "yearly";
    /** Paid by transfer or YouCan Pay: no renewal, the Parent pays the next period. */
    prepaid: boolean;
  } | null;
  /** The payment methods offered, card first. */
  methods: PaymentMethod[];
  /** The latest bank transfers, newest first, each with its page. */
  transfers: { reference: string; amountMinor: number; status: string; href: string }[];
  pro: { monthlyMinor: number; yearlyMinor: number; credits: number; children: number };
  pack: { id: string; credits: number; priceMinor: number } | null;
  /** Back from the payment page: the webhook may not have arrived yet. */
  returned: boolean;
}

export interface PlanActions {
  buyPro: (period: "monthly" | "yearly", method: PaymentMethod) => Promise<void>;
  buyPack: (packId: string, method: PaymentMethod) => Promise<void>;
  cancel: () => Promise<void>;
  resume: () => Promise<void>;
}

function useMoney() {
  const { locale } = useLocale();
  return (minor: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "MAD" }).format(minor / 100);
}

function useDay() {
  const { locale } = useLocale();
  return (date: Date) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(date);
}

export function PlanSection({ summary, actions }: { summary: PlanSummary; actions: PlanActions }) {
  const { billing: text, paymentMethods } = useMessages();
  const money = useMoney();
  const day = useDay();
  const [busy, start] = useTransition();
  const [method, setMethod] = useState<PaymentMethod>(summary.methods[0] ?? "card");
  const run = (action: () => Promise<void>) => () => start(action);
  const { subscription, pro, pack } = summary;
  const status = !subscription
    ? null
    : subscription.prepaid
      ? format(paymentMethods.prepaid, { date: day(subscription.paidUntil) })
      : subscription.graceEndsAt
        ? format(text.grace, { date: day(subscription.graceEndsAt) })
        : subscription.cancelAtPeriodEnd
          ? format(text.endsOn, { date: day(subscription.paidUntil) })
          : format(text.renews, {
              date: day(subscription.paidUntil),
              amount: money(subscription.amountMinor),
            });
  return (
    <section aria-labelledby="plan-title" className="space-y-4">
      <h2 id="plan-title" className="text-[22px] font-medium tracking-[-0.02em]">
        {text.title}
      </h2>
      {summary.returned && <FormMessage tone="info">{text.returned}</FormMessage>}
      <p className="text-[15px]">
        {format(text.current, { plan: summary.planName })} {status}
      </p>
      {summary.methods.length > 1 && (
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px]">
          <legend className="mb-2 text-[13px] text-muted-foreground">{paymentMethods.label}</legend>
          {summary.methods.map((option) => (
            <label key={option} className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="payment-method"
                value={option}
                checked={method === option}
                onChange={() => setMethod(option)}
                className="accent-forest"
              />
              {paymentMethods[option]}
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex flex-wrap gap-3">
        {subscription?.prepaid && method !== "card" && (
          <button
            type="button"
            disabled={busy}
            onClick={run(() => actions.buyPro(subscription.period, method))}
            className={PRIMARY}
          >
            {paymentMethods.payNext}
          </button>
        )}
        {!subscription && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={run(() => actions.buyPro("monthly", method))}
              className={PRIMARY}
            >
              {format(text.monthly, { amount: money(pro.monthlyMinor) })}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={run(() => actions.buyPro("yearly", method))}
              className={SECONDARY}
            >
              {format(text.yearly, { amount: money(pro.yearlyMinor) })}
            </button>
          </>
        )}
        {subscription && !subscription.prepaid && !subscription.cancelAtPeriodEnd && (
          <button
            type="button"
            disabled={busy}
            onClick={() => window.confirm(text.confirmCancel) && start(actions.cancel)}
            className={SECONDARY}
          >
            {text.cancel}
          </button>
        )}
        {subscription?.cancelAtPeriodEnd && (
          <button type="button" disabled={busy} onClick={run(actions.resume)} className={SECONDARY}>
            {text.resume}
          </button>
        )}
      </div>
      {!subscription && (
        <p className="text-[13px] text-muted-foreground">
          {format(text.proPitch, { credits: pro.credits, children: pro.children })}
        </p>
      )}
      {pack && (
        <div className="space-y-2 pt-2">
          <h3 className="text-[17px] font-medium">{text.packTitle}</h3>
          <button
            type="button"
            disabled={busy}
            onClick={run(() => actions.buyPack(pack.id, method))}
            className={SECONDARY}
          >
            {format(text.pack, { credits: pack.credits, amount: money(pack.priceMinor) })}
          </button>
          <p className="text-[13px] text-muted-foreground">{text.packHint}</p>
        </div>
      )}
      {summary.transfers.length > 0 && (
        <div className="space-y-2 pt-2">
          <h3 className="text-[17px] font-medium">{paymentMethods.transfers}</h3>
          <ul className="space-y-1 text-[14px]">
            {summary.transfers.map((transfer) => (
              <li key={transfer.reference} className="flex flex-wrap gap-x-3">
                <a href={transfer.href} className="font-medium underline underline-offset-4">
                  <bdi>{transfer.reference}</bdi>
                </a>
                <span>{money(transfer.amountMinor)}</span>
                <span className="text-muted-foreground">{transfer.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
