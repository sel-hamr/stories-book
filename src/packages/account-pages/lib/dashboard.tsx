import type { ReactNode } from "react";
import { Reveal } from "../../motion-kit/index";
import { cx, NotchCard, Picture, PillLink } from "../../ui/index";

/** The grid the Account cards sit on. */
export function Dashboard({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 lg:grid-cols-12">{children}</div>;
}

/** One card of the Account dashboard. `span` is its width on the 12-column grid. */
export function Panel({
  span,
  delay = 0,
  className,
  children,
}: {
  span: string;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Reveal delay={delay} className={cx("min-w-0", span)}>
      <div className={cx("h-full rounded-[32px] bg-muted p-6 sm:p-8", className)}>{children}</div>
    </Reveal>
  );
}

/** The dark picture card with the call to make a Story, cut like the home page's featured plan. */
export function StoryCallout({ title, cta }: { title: string; cta: string }) {
  return (
    <NotchCard
      radius={32}
      notch={{ corner: "tr", width: 120, height: 52, radius: 16, inner: 28 }}
      className="relative flex h-full min-h-[280px] flex-col justify-end bg-[#0b1d16] p-6 text-white sm:p-8"
    >
      <Picture name="night" sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(8_26_19/0.1),rgb(8_26_19/0.35)_45%,rgb(8_26_19/0.9))]"
      />
      <div className="relative">
        <p className="max-w-[16ch] font-display text-[clamp(26px,2.4vw,34px)] leading-[1.05] font-medium tracking-[-0.03em] text-balance">
          {title}
        </p>
        <PillLink href="/stories?new" className="mt-6">
          {cta}
        </PillLink>
      </div>
    </NotchCard>
  );
}
