import { useId, useState } from "react";
import { useMessages } from "../../i18n/client";
import { Reveal, RevealText } from "../../motion-kit/index";
import { ArrowUpRight, CONTAINER, cx, LEAD, NotchCard, TITLE } from "../../ui/index";

interface ItemProps {
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
}

function Item({ question, answer, open, onToggle }: ItemProps) {
  const id = useId();
  return (
    <div
      className={cx(
        "rounded-[28px] p-2 transition-colors duration-500",
        open ? "bg-muted" : "bg-muted/55 hover:bg-muted",
      )}
    >
      <h3>
        <button
          id={`${id}-button`}
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="group/toggle flex w-full items-center justify-between gap-6 rounded-[20px] ps-4 text-start text-[17px] font-medium tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:ps-5 sm:text-[19px]"
        >
          {question}
          <span
            aria-hidden
            className={cx(
              "relative grid size-12 shrink-0 place-items-center rounded-[20px] transition-[background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:size-14",
              open
                ? "bg-foreground text-background"
                : "bg-background group-hover/toggle:bg-background/70",
            )}
          >
            <span
              className={cx(
                "relative grid place-items-center transition-[rotate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                open && "rotate-45",
              )}
            >
              <span className="absolute h-[1.5px] w-3.5 rounded-full bg-current" />
              <span className="absolute h-3.5 w-[1.5px] rounded-full bg-current" />
            </span>
          </span>
        </button>
      </h3>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-button`}
        className={cx(
          "grid transition-[grid-template-rows,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "blur-0 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 blur-sm",
        )}
      >
        <div className="overflow-hidden">
          <p className="max-w-[40rem] px-4 pt-2 pb-4 text-[15.5px] leading-relaxed text-muted-foreground sm:px-5 sm:pb-5">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}

export function Questions() {
  const { faq } = useMessages();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section id="faq" aria-labelledby="faq-title" className="relative py-24 sm:py-32">
      <div className={cx(CONTAINER, "grid gap-12 lg:grid-cols-12 lg:gap-10")}>
        <div className="lg:col-span-5">
          <RevealText
            as="h2"
            id="faq-title"
            className={cx(TITLE, "max-w-[12ch]")}
            segments={[faq.titleStart, { text: faq.titleMuted, muted: true }]}
          />
          <Reveal delay={0.1}>
            <p className={cx(LEAD, "mt-6 max-w-[24rem]")}>{faq.lead}</p>
          </Reveal>
          <Reveal delay={0.15} className="relative mt-10 max-w-[26rem]">
            <NotchCard
              radius={32}
              notch={{ corner: "br", width: 76, height: 76, radius: 20, inner: 42 }}
              className="relative bg-ink p-7 text-ink-foreground"
            >
              <p className="font-display text-[22px] font-medium tracking-[-0.01em]">
                {faq.curious}
              </p>
              <p className="mt-2 max-w-[min(17rem,calc(100%-56px))] text-[14.5px] leading-snug text-ink-foreground/70">
                {faq.curiousBody}
              </p>
            </NotchCard>
            <a
              href="mailto:hello@storiesbook.ma"
              aria-label={faq.emailTeam}
              className="absolute end-0 bottom-0 grid size-[68px] place-items-center rounded-full bg-sun text-[#14342a] transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-45 rtl:hover:-rotate-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95"
            >
              <ArrowUpRight className="size-5" />
            </a>
          </Reveal>
        </div>
        <div className="flex flex-col gap-2 lg:col-span-7">
          {faq.items.map((item, index) => (
            <Reveal key={item.question} delay={0.04 * index} y={18}>
              <Item
                question={item.question}
                answer={item.answer}
                open={openIndex === index}
                onToggle={() => setOpenIndex(openIndex === index ? null : index)}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
