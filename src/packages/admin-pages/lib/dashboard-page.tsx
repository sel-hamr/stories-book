"use client";

import type { AdminDashboard, DashboardPeriod, Metric } from "../../admin/index";
import type { PaymentMethod } from "../../payments/index";
import { PRINTED_BOOK_STATUSES } from "../../printing/index";
import { cx } from "../../ui/index";
import { AdminFrame } from "./admin-frame";
import { CARD, FOCUS, mad, STATUS_LABELS } from "./styles";

const PERIODS: { id: DashboardPeriod; label: string }[] = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "12m", label: "12 months" },
];

/** A small trend line of the values, oldest left. */
function Sparkline({ values }: { values: number[] }) {
  const width = 160;
  const height = 36;
  const top = Math.max(...values, 0);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const y = (value: number) => (top === 0 ? height - 2 : height - 2 - (value / top) * (height - 4));
  const points = values.map((value, index) => `${index * step},${y(value)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-4 h-9 w-full text-forest dark:text-sun"
      aria-hidden
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Tile({
  label,
  metric,
  show,
}: {
  label: string;
  metric: Metric;
  show: (value: number) => string;
}) {
  return (
    <div className={CARD}>
      <p className="text-[14px] text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-[36px] leading-none tabular-nums">
        {show(metric.total)}
      </p>
      <Sparkline values={metric.trend} />
    </div>
  );
}

const count = (value: number) => String(Math.round(value));
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
const usd = (value: number) => `$${value.toFixed(2)}`;

// A Record, so a new payment method can't be left off the dashboard.
const REVENUE_LABELS: Record<PaymentMethod, string> = {
  card: "Card",
  youcanpay: "YouCan Pay",
  transfer: "Bank transfer",
};

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className={CARD}>
      <p className="text-[14px] text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-[36px] leading-none tabular-nums">{value}</p>
    </div>
  );
}

export function AdminDashboardPage({ numbers }: { numbers: AdminDashboard }) {
  return (
    <AdminFrame area="/admin" title="Admin" lead="How the business is doing.">
      <nav aria-label="Period" className="flex gap-2">
        {PERIODS.map((period) => (
          <a
            key={period.id}
            href={`/admin?period=${period.id}`}
            aria-current={period.id === numbers.period ? "page" : undefined}
            className={cx(
              "inline-flex h-9 items-center rounded-full px-4 text-[14px]",
              period.id === numbers.period
                ? "bg-foreground text-background"
                : "border border-foreground/12",
              FOCUS,
            )}
          >
            {period.label}
          </a>
        ))}
      </nav>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Sign-ups" metric={numbers.signUps} show={count} />
        <Tile label="Stories generated" metric={numbers.storiesGenerated} show={count} />
        <Tile label="Generation failure rate" metric={numbers.failureRate} show={percent} />
        <Tile label="AI cost (USD)" metric={numbers.aiCostUsd} show={usd} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Figure label="Active Pro Accounts (now)" value={String(numbers.commerce.activePro)} />
        <a href="/admin/payments" className={cx("block hover:bg-muted/50", FOCUS)}>
          <Figure
            label="Pending payments to review (now)"
            value={String(numbers.commerce.pendingPayments)}
          />
        </a>
        <a href="/admin/public-stories" className={cx("block hover:bg-muted/50", FOCUS)}>
          <Figure
            label="Public Stories to review (now)"
            value={String(numbers.moderation.reviews)}
          />
        </a>
        <a href="/admin/public-stories" className={cx("block hover:bg-muted/50", FOCUS)}>
          <Figure
            label="Reported Public Stories (now)"
            value={String(numbers.moderation.reports)}
          />
        </a>
      </div>
      <section aria-label="Printed Books by status (now)" className={CARD}>
        <p className="text-[14px] text-muted-foreground">Printed Books by status (now)</p>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          {PRINTED_BOOK_STATUSES.map((status) => (
            <li key={status}>
              <a
                href={`/admin/printed-books?status=${status}`}
                className={cx("text-[14px] hover:underline", FOCUS)}
              >
                {STATUS_LABELS[status]}{" "}
                <span className="font-display text-[22px] tabular-nums">
                  {numbers.printedBooks[status]}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {Object.entries(REVENUE_LABELS).map(([method, label]) => (
          <Figure
            key={method}
            label={`${label} revenue over the period`}
            value={mad(numbers.commerce.revenueMinorByMethod[method as PaymentMethod])}
          />
        ))}
      </div>
    </AdminFrame>
  );
}
