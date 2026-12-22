"use client";

import { useActionState, useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx } from "../../ui/index";
import { AccountFrame } from "./account-frame";
import { FormMessage } from "./fields";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const INPUT =
  "mt-2 block h-12 w-full rounded-2xl border border-foreground/15 bg-background px-4 text-[16px] outline-none focus:border-ring";
const PRIMARY = cx(
  "inline-flex h-11 items-center justify-center rounded-full bg-forest px-5 text-[14px] font-semibold text-[#f8f4ec] transition-colors duration-300 hover:bg-forest/85 disabled:opacity-60 dark:bg-sun dark:text-[#14342a]",
  FOCUS,
);

export type ReceiptError =
  "invalid-file" | "too-large" | "invalid-details" | "already-decided" | "not-found";
export type ReceiptState = { sent?: number; error?: ReceiptError };

/** One bank transfer as the Parent sees it, prepared by the page. */
export interface TransferView {
  reference: string;
  amountMinor: number;
  purchase: { kind: "pro"; period: "monthly" | "yearly" } | { kind: "pack"; credits: number };
  status: "awaiting-receipt" | "in-review" | "validated" | "rejected";
  rejectionReason: string | null;
}

function Copyable({ label, value }: { label: string; value: string }) {
  const text = useMessages().transfer;
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/10 py-3">
      <dt className="text-[14px] text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-3">
        <bdi dir="ltr" className="font-mono text-[16px] font-medium">
          {value}
        </bdi>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}
          className={cx("text-[13px] underline underline-offset-4", FOCUS)}
        >
          {copied ? text.copied : text.copy}
        </button>
      </dd>
    </div>
  );
}

export function TransferPage({
  transfer,
  bank,
  submit,
  admin,
}: {
  transfer: TransferView;
  bank: { holder: string; bank: string; rib: string };
  submit: (state: ReceiptState, formData: FormData) => Promise<ReceiptState>;
  admin?: boolean;
}) {
  const text = useMessages().transfer;
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(submit, {});
  const amount = new Intl.NumberFormat(locale, { style: "currency", currency: "MAD" }).format(
    transfer.amountMinor / 100,
  );
  const purchase =
    transfer.purchase.kind === "pro"
      ? text.pro[transfer.purchase.period]
      : format(text.pack, { credits: transfer.purchase.credits });
  const open = transfer.status === "awaiting-receipt" || transfer.status === "in-review";
  return (
    <AccountFrame admin={admin} title={text.title} lead={text.lead}>
      <div className="grid gap-12 lg:grid-cols-2">
        <section className="space-y-4">
          <dl>
            <div className="flex justify-between gap-2 border-b border-foreground/10 py-3">
              <dt className="text-[14px] text-muted-foreground">{text.purchase}</dt>
              <dd className="font-medium">{purchase}</dd>
            </div>
            <Copyable label={text.amount} value={(transfer.amountMinor / 100).toFixed(2)} />
            <Copyable label={text.reference} value={transfer.reference} />
            <div className="flex justify-between gap-2 border-b border-foreground/10 py-3">
              <dt className="text-[14px] text-muted-foreground">{text.holder}</dt>
              <dd>{bank.holder}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-foreground/10 py-3">
              <dt className="text-[14px] text-muted-foreground">{text.bank}</dt>
              <dd>{bank.bank}</dd>
            </div>
            <Copyable label={text.rib} value={bank.rib} />
          </dl>
          <p className="text-[15px]">
            <span className="text-muted-foreground">{text.statusLabel}: </span>
            <span className="font-medium">{text.status[transfer.status]}</span>
            <span className="text-muted-foreground"> ({amount})</span>
          </p>
          {transfer.status === "rejected" && transfer.rejectionReason && (
            <FormMessage tone="error">
              {format(text.rejected, { reason: transfer.rejectionReason })}
            </FormMessage>
          )}
        </section>
        {open && (
          <section aria-labelledby="receipt-title" className="space-y-4">
            <h2 id="receipt-title" className="text-[22px] font-medium tracking-[-0.02em]">
              {transfer.status === "in-review" ? text.replace : text.receiptTitle}
            </h2>
            <p className="text-[14px] text-muted-foreground">{text.receiptHint}</p>
            <form action={action} className="space-y-4">
              <label className="block">
                <span className="text-[14px] font-medium">{text.file}</span>
                <input
                  name="receipt"
                  type="file"
                  required
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className={cx(INPUT, "pt-3 text-[14px]")}
                />
              </label>
              <label className="block">
                <span className="text-[14px] font-medium">{text.declaredAmount}</span>
                <input name="amount" inputMode="decimal" dir="ltr" className={INPUT} />
              </label>
              <label className="block">
                <span className="text-[14px] font-medium">{text.paidOn}</span>
                <input name="paidOn" type="date" dir="ltr" className={INPUT} />
              </label>
              <FormMessage tone="error">{state.error && text.errors[state.error]}</FormMessage>
              {state.sent && <FormMessage tone="info">{text.sent}</FormMessage>}
              <button type="submit" disabled={pending} aria-busy={pending} className={PRIMARY}>
                {text.submit}
              </button>
            </form>
          </section>
        )}
      </div>
      <a href="/account" className={cx("text-[14px] underline underline-offset-4", FOCUS)}>
        {text.back}
      </a>
    </AccountFrame>
  );
}
