import { FlowField } from "../../flow-field/index";
import { useMessages } from "../../i18n/client";
import { Reveal, RevealText } from "../../motion-kit/index";
import { CONTAINER, cx, Picture, PillLink } from "../../ui/index";

const SOURCES = {
  light: "/media/hero-light.jpg",
  dark: "/media/hero-dark.jpg",
  mask: "/media/hero-mask.png",
};
export function FinalCta() {
  const { finalCta } = useMessages();
  return (
    <section
      id="start"
      aria-labelledby="start-title"
      className="relative px-2 pt-20 sm:px-3 sm:pt-28"
    >
      <div className="group/cta relative isolate flex min-h-[min(88svh,860px)] flex-col overflow-hidden rounded-[32px] bg-muted sm:rounded-[44px]">
        <div className="absolute inset-0 -z-20 hidden group-has-[[data-failed]]/cta:block">
          <Picture
            name="hero-light"
            sizes="100vw"
            className="object-cover object-[56%_50%] dark:hidden"
          />
          <Picture
            name="hero-dark"
            sizes="100vw"
            className="hidden object-cover object-[56%_50%] dark:block"
          />
          <span className="absolute inset-x-0 bottom-0 h-[40%] bg-[linear-gradient(to_top,var(--muted),transparent)]" />
        </div>
        <FlowField
          sources={SOURCES}
          fit={{ focus: [0.62, 0.5], zoom: 1.18 }}
          intro={false}
          className="-z-10"
        />
        <span
          aria-hidden
          data-fade-into
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%]"
        />
        <div className={cx(CONTAINER, "relative pt-14 pb-12 sm:pt-20")}>
          <RevealText
            as="h2"
            id="start-title"
            className="max-w-[12ch] font-display text-[clamp(48px,7.4vw,124px)] leading-[0.96] font-medium tracking-[-0.04em]"
            segments={[finalCta.titleStart, { text: finalCta.titleMuted, muted: true }]}
          />
          <Reveal delay={0.15}>
            <p className="mt-6 max-w-[22rem] text-[16px] leading-[1.6] text-pretty text-foreground sm:text-[17px]">
              {finalCta.lead}
            </p>
          </Reveal>
          <Reveal delay={0.25} className="mt-9 flex flex-wrap items-center gap-4">
            <PillLink href="#pricing">{finalCta.cta}</PillLink>
            <a
              href="#how-it-works"
              className="inline-flex h-14 items-center rounded-full px-5 text-[15px] font-medium transition-colors duration-300 hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {finalCta.secondary}
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
