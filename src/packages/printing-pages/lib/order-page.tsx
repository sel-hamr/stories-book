"use client";

import { useActionState, useState } from "react";
import { AccountFrame } from "../../account-pages/shell";
import { useLocale, useMessages } from "../../i18n/client";
import { format, formatMoney } from "../../i18n/index";
import type { PaymentMethod } from "../../payments/index";
import type { PrintedBookPrice } from "../../printing/index";
import { PaymentChoice } from "./payment-choice";
import { INPUT, PRIMARY, ROW, SECONDARY } from "./styles";

export type OrderError =
  "chapters" | "recipient" | "phone" | "address" | "city" | "not-payable" | "unavailable";
export type OrderState = { error?: OrderError };

export interface OrderPageProps {
  storyId: string;
  chapters: { id: string; chapter: number; title: string }[];
  price: PrintedBookPrice;
  planName: string;
  methods: PaymentMethod[];
  /** Records the order and sends the Parent to pay it. */
  order: (state: OrderState, formData: FormData) => Promise<OrderState>;
  admin?: boolean;
}

/** Orders a Printed Book of a Story: its Chapters, the address and how to pay. */
export function PrintedBookOrderPage({
  storyId,
  chapters,
  price,
  planName,
  methods,
  order,
  admin,
}: OrderPageProps) {
  const messages = useMessages();
  const text = messages.printing;
  const { locale } = useLocale();
  const money = (minor: number) => formatMoney(minor, locale);
  const [state, action, pending] = useActionState(order, {});
  const [cod, setCod] = useState(false);
  const field = (name: "recipient" | "phone" | "address" | "city", type = "text") => (
    <label className="block">
      <span className="text-[14px] font-medium">{text[name]}</span>
      <input
        name={name}
        type={type}
        required
        autoComplete={
          { recipient: "name", phone: "tel", address: "street-address", city: "address-level2" }[
            name
          ]
        }
        aria-invalid={state.error === name || undefined}
        dir={type === "tel" ? "ltr" : undefined}
        className={INPUT}
      />
    </label>
  );
  return (
    <AccountFrame admin={admin} title={text.title} lead={text.lead}>
      <form action={action} className="grid gap-12 lg:grid-cols-2">
        <div className="space-y-8">
          {chapters.length > 1 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-[17px] font-medium">{text.chapters}</legend>
              {chapters.map((chapter) => (
                <label key={chapter.id} className="flex items-center gap-3 text-[15px]">
                  <input
                    type="checkbox"
                    name="storyIds"
                    value={chapter.id}
                    defaultChecked={chapter.id === storyId}
                    className="accent-forest"
                  />
                  {format(text.chapter, { number: chapter.chapter, title: chapter.title })}
                </label>
              ))}
            </fieldset>
          )}
          {chapters.length <= 1 && <input type="hidden" name="storyIds" value={storyId} />}
          <fieldset className="space-y-4">
            <legend className="mb-2 text-[17px] font-medium">{text.delivery}</legend>
            {field("recipient")}
            {field("phone", "tel")}
            {field("address")}
            {field("city")}
          </fieldset>
        </div>
        <div className="space-y-6">
          <dl>
            <div className={ROW}>
              <dt>{text.book}</dt>
              <dd>{money(price.bookMinor)}</dd>
            </div>
            {price.discountMinor > 0 && (
              <div className={ROW}>
                <dt>{format(text.discount, { plan: planName, percent: price.discountPercent })}</dt>
                <dd>−{money(price.discountMinor)}</dd>
              </div>
            )}
            <div className={ROW}>
              <dt>{text.deliveryFee}</dt>
              <dd>{money(price.deliveryMinor)}</dd>
            </div>
            <div className={`${ROW} font-semibold`}>
              <dt>{text.total}</dt>
              <dd>{money(price.totalMinor)}</dd>
            </div>
          </dl>
          <fieldset className="space-y-3 text-[15px]">
            <legend className="mb-2 text-[17px] font-medium">{text.paymentTitle}</legend>
            <label className="flex items-start gap-3">
              <input
                type="radio"
                name="payment"
                value="full"
                checked={!cod}
                onChange={() => setCod(false)}
                className="mt-1 accent-forest"
              />
              {format(text.full, { amount: money(price.totalMinor) })}
            </label>
            <label className="flex items-start gap-3">
              <input
                type="radio"
                name="payment"
                value="cod"
                checked={cod}
                onChange={() => setCod(true)}
                className="mt-1 accent-forest"
              />
              {format(text.cod, {
                amount: money(price.depositMinor),
                cash: money(price.totalMinor - price.depositMinor),
              })}
            </label>
            {cod && <p className="text-[13px] text-muted-foreground">{text.codHint}</p>}
          </fieldset>
          <PaymentChoice methods={methods} />
          {state.error && (
            <p role="alert" className="rounded-2xl bg-coral/12 px-4 py-3 text-[14px]">
              {text.errors[state.error]}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={pending} aria-busy={pending} className={PRIMARY}>
              {text.submit}
            </button>
            <a href={`/stories/${storyId}`} className={SECONDARY}>
              {messages.stories.reader.back}
            </a>
          </div>
        </div>
      </form>
    </AccountFrame>
  );
}
