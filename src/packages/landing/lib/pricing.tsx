import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { FlowField } from "../../flow-field/index";
import { EASE, Reveal, RevealText, useReducedMotion } from "../../motion-kit/index";
import { Check, CONTAINER, cx, LEAD, NotchCard, Picture, PillLink, TITLE } from "../../ui/index";

const SOURCES = {
  light: "/media/night.jpg",
  dark: "/media/night.jpg",
  mask: "/media/night-mask.png",
};
const PERIODS = ["monthly", "yearly"] as const;
type Period = (typeof PERIODS)[number];

// Starting values from the spec: an Admin edits Plans without a deploy, so the page says "from".
const PLANS = [
  {
    name: "Free",
    blurb: "To meet Stories Book with one child.",
    monthly: 0,
    yearly: 0,
    unit: "to start",
    cta: "Start free",
    href: "#start",
    featured: false,
    features: [
      "2 welcome Credits, about 2 short Stories",
      "1 Child Profile",
      "Every Theme, Style and Tone",
      "PDF with a watermark",
    ],
  },
  {
    name: "Pro",
    blurb: "For a new Story every week.",
    monthly: 99,
    yearly: 83,
    unit: "MAD a month",
    cta: "Go Pro",
    href: "#start",
    featured: true,
    features: [
      "8 Credits a month, about 8 Stories",
      "Up to 4 Child Profiles",
      "HD illustrations and narration",
      "Clean PDF, 15% off Printed Books",
    ],
  },
  {
    name: "Printed Book",
    blurb: "A real book of any Story, for the shelf.",
    monthly: 249,
    yearly: 249,
    unit: "MAD + delivery",
    cta: "See how printing works",
    href: "#faq",
    featured: false,
    features: [
      "Printed and bound in Morocco",
      "Delivered to your door",
      "Pay by card, transfer or on delivery",
      "Several Chapters in one book",
    ],
  },
];

/** Rolls to the new amount when the billing period changes. */
function Price({ value }: { value: number }) {
  const reduced = useReducedMotion();
  return (
    <span className="relative -mx-[0.2em] -my-[0.35em] inline-flex [mask-image:linear-gradient(to_bottom,transparent,black_28%,black_72%,transparent)] px-[0.2em] py-[0.35em]">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={!reduced && { opacity: 0, y: "60%", filter: "blur(8px)" }}
          animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-60%", filter: "blur(8px)" }}
          transition={{ duration: 0.55, ease: EASE }}
          className="inline-block tabular-nums"
        >
          {value === 0 ? "0" : value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Pricing() {
  const [billing, setBilling] = useState<Period>("yearly");
  const reduced = useReducedMotion();
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="relative py-24 sm:py-32">
      <div className={CONTAINER}>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <RevealText
              as="h2"
              id="pricing-title"
              className={cx(TITLE, "max-w-[14ch]")}
              segments={["Simple plans,", { text: "paid in dirhams", muted: true }]}
            />
            <Reveal delay={0.1}>
              <p className={cx(LEAD, "mt-6 max-w-[26rem]")}>
                Start free, go Pro when bedtime asks for a new Story every week. Prices are starting
                prices in MAD and may change.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.15}>
            <div
              role="group"
              aria-label="Billing period"
              className="flex rounded-full bg-muted p-1.5"
            >
              {PERIODS.map((period) => (
                <button
                  key={period}
                  type="button"
                  aria-pressed={billing === period}
                  onClick={() => setBilling(period)}
                  className={cx(
                    "relative h-11 rounded-full px-5 text-[14px] font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    billing === period
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {billing === period ? (
                    <motion.span
                      layoutId="billing"
                      transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
                      className="absolute inset-0 rounded-full bg-background shadow-[0_6px_18px_-12px_rgb(0_0_0/0.35)]"
                    />
                  ) : null}
                  <span className="relative">
                    {period === "monthly" ? "Monthly" : "Yearly"}
                    {period === "yearly" ? (
                      <>
                        <span aria-hidden className="ml-2 text-muted-foreground">
                          -17%
                        </span>
                        <span className="sr-only">, save 17%</span>
                      </>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>
        <div className="mt-14 grid gap-3 lg:mt-20 lg:grid-cols-3">
          {PLANS.map((plan, index) => {
            const price = billing === "monthly" ? plan.monthly : plan.yearly;
            const featured = plan.featured;
            return (
              <Reveal key={plan.name} delay={0.06 * index} className="h-full">
                <div className="group relative h-full">
                  <NotchCard
                    radius={36}
                    notch={
                      plan.featured
                        ? { corner: "tr", width: 150, height: 58, radius: 18, inner: 33 }
                        : undefined
                    }
                    className={cx(
                      "relative flex h-full flex-col p-7 sm:p-9",
                      featured ? "bg-[#0b1d16] text-white" : "bg-muted",
                    )}
                  >
                    {featured ? (
                      <>
                        <Picture
                          name="night"
                          sizes="(min-width: 1024px) 33vw, 100vw"
                          className="hidden object-cover group-has-[[data-failed]]:block"
                        />
                        <FlowField
                          sources={SOURCES}
                          fit={{ focus: [0.5, 0.4], zoom: 1 }}
                          intro={false}
                        />
                        <span
                          aria-hidden
                          data-fade-into
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
                        />
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(8_26_19/0.16),rgb(8_26_19/0.04)_30%,rgb(8_26_19/0.55)_64%,rgb(8_26_19/0.88))]"
                        />
                      </>
                    ) : null}
                    <div className="relative flex h-full flex-col">
                      <p className="font-display text-[22px] font-medium tracking-[-0.01em]">
                        {plan.name}
                      </p>
                      <p
                        className={cx(
                          "mt-1.5 text-[14.5px]",
                          featured ? "text-white/75" : "text-muted-foreground",
                        )}
                      >
                        {plan.blurb}
                      </p>
                      <p className="mt-12 flex flex-wrap items-baseline gap-2">
                        {plan.monthly > 0 ? (
                          <span
                            className={cx(
                              "w-full text-[13px]",
                              featured ? "text-white/70" : "text-muted-foreground",
                            )}
                          >
                            Starting at
                          </span>
                        ) : null}
                        <span className="font-display text-[clamp(52px,5vw,68px)] leading-none font-medium tracking-[-0.04em]">
                          <Price value={price} />
                        </span>
                        <span
                          className={cx(
                            "text-[14px]",
                            featured ? "text-white/80" : "text-muted-foreground",
                          )}
                        >
                          {plan.unit}
                          {plan.featured && billing === "yearly" ? ", 990 MAD billed yearly" : ""}
                        </span>
                      </p>
                      <ul className="mt-10 flex flex-col gap-3">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex gap-3 text-[15px]">
                            <Check
                              className={cx(
                                "mt-[3px] size-4 shrink-0",
                                featured ? "text-white/70" : "text-muted-foreground",
                              )}
                            />
                            <span className={featured ? "text-white/85" : "text-foreground/85"}>
                              {feature}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto pt-12">
                        {featured ? (
                          <PillLink href={plan.href} className="w-full">
                            {plan.cta}
                          </PillLink>
                        ) : (
                          <a
                            href={plan.href}
                            className="inline-flex h-14 w-full items-center justify-center rounded-full bg-background text-[15px] font-medium transition-[background-color,scale] duration-300 hover:bg-background/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-[0.98]"
                          >
                            {plan.cta}
                          </a>
                        )}
                      </div>
                    </div>
                  </NotchCard>
                  {plan.featured ? (
                    <span className="absolute top-0 right-0 flex h-[50px] w-[142px] items-center justify-center rounded-full bg-sun text-[13px] font-medium text-[#14342a]">
                      Most loved
                    </span>
                  ) : null}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
