import type { Balance } from "../../billing/index";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";

/** The Parent's Credits, split into Plan Credits (spent first, reset) and Pack Credits (kept). */
export function CreditsBalance({
  balance,
  planName,
  shortStoryCost,
}: {
  balance: Balance;
  planName: string;
  /** Credits a short Story costs now, for "about N short Stories". */
  shortStoryCost: number;
}) {
  const text = useMessages().family.credits;
  const buckets = [
    { label: text.plan, hint: format(text.planHint, { plan: planName }), value: balance.plan },
    { label: text.pack, hint: text.packHint, value: balance.pack },
  ];
  return (
    <section aria-labelledby="credits-title" className="space-y-4">
      <h2 id="credits-title" className="text-[22px] font-medium tracking-[-0.02em]">
        {text.title}
      </h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        {buckets.map((bucket) => (
          <div key={bucket.label} className="rounded-3xl border border-foreground/12 p-5">
            <dt className="text-[14px] font-medium">{bucket.label}</dt>
            <dd className="mt-1 font-display text-[40px] leading-none font-medium tabular-nums">
              {bucket.value}
            </dd>
            <dd className="mt-2 text-[13px] leading-[1.5] text-muted-foreground">{bucket.hint}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[14px] text-muted-foreground">
        {format(text.total, {
          total: balance.total,
          stories: Math.floor(balance.total / Math.max(1, shortStoryCost)),
        })}
      </p>
    </section>
  );
}
