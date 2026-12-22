"use client";

import type { AdminDashboard, DashboardPeriod, Metric } from "../../admin/index";
import { cx } from "../../ui/index";
import { AdminFrame } from "./admin-frame";
import { CARD, FOCUS, mad } from "./styles";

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
        <div className={CARD}>
          <p className="text-[14px] text-muted-foreground">Active Pro Accounts (now)</p>
          <p className="mt-1 font-display text-[36px] leading-none tabular-nums">
            {numbers.commerce.activePro}
          </p>
        </div>
        <div className={CARD}>
          <p className="text-[14px] text-muted-foreground">Card revenue over the period</p>
          <p className="mt-1 font-display text-[36px] leading-none tabular-nums">
            {mad(numbers.commerce.revenueMinorByMethod.card)}
          </p>
        </div>
      </div>
    </AdminFrame>
  );
}
