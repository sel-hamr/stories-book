import { FlowField } from "../../flow-field/index";
import { Reveal, RevealText } from "../../motion-kit/index";
import { CONTAINER, cx, LEAD, Picture, PillLink } from "../../ui/index";

const SOURCES = {
  light: "/media/hero-light.jpg",
  dark: "/media/hero-dark.jpg",
  mask: "/media/hero-mask.png",
};
export function FinalCta() {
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
            className="object-cover object-[62%_40%] dark:hidden"
          />
          <Picture
            name="hero-dark"
            sizes="100vw"
            className="hidden object-cover object-[62%_40%] dark:block"
          />
          <span className="absolute inset-x-0 bottom-0 h-[40%] bg-[linear-gradient(to_top,var(--muted),transparent)]" />
        </div>
        <FlowField
          sources={SOURCES}
          fit={{ focus: [0.3, 0.42], zoom: 1.28 }}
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
            className="max-w-[11ch] text-[clamp(48px,7.6vw,128px)] leading-[0.94] font-medium tracking-[-0.055em]"
            segments={["Bring the next idea", { text: "into focus", muted: true }]}
          />
          <Reveal delay={0.15}>
            <p className={cx(LEAD, "mt-6 max-w-[22rem] text-foreground/80")}>
              Start with a loose sentence today. Your first draft is a few seconds away.
            </p>
          </Reveal>
          <Reveal delay={0.25} className="mt-9 flex flex-wrap items-center gap-4">
            <PillLink href="#pricing">Start creating</PillLink>
            <a
              href="mailto:hello@softfocus.example.com"
              className="inline-flex h-14 items-center rounded-full px-5 text-[15px] font-medium transition-colors duration-300 hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              Talk to the team
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
