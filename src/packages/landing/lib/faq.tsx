import { useId, useState } from "react";
import { Reveal, RevealText } from "../../motion-kit/index";
import { ArrowUpRight, CONTAINER, cx, LEAD, NotchCard, TITLE } from "../../ui/index";

const QUESTIONS = [
  {
    question: "What happens to my child's photo?",
    answer:
      "It is used once to draw an illustrated Avatar, then deleted straight away. We keep the Avatar, never the photo, and we ask your consent before it goes to the illustration provider.",
  },
  {
    question: "How long is a Story?",
    answer:
      "You choose 8, 12 or 16 illustrated pages. Longer Stories cost more Credits, and you can always continue with a new Chapter.",
  },
  {
    question: "Which languages can I choose?",
    answer:
      "French, English and Arabic. Each Story is written in one of them, and Arabic Stories read right to left.",
  },
  {
    question: "Can several children be in the same Story?",
    answer:
      "Yes. Add a Child Profile for each of them, then pick who stars. Pets, grandparents and friends can join as Secondary Characters.",
  },
  {
    question: "How do Printed Books work?",
    answer:
      "Order a printed copy of any finished Story. We print and bind it, then deliver it anywhere in Morocco. Pay by card, bank transfer or cash on delivery with a deposit.",
  },
  {
    question: "How do I pay, and can I cancel?",
    answer:
      "Plans are paid in MAD by card, with a bank transfer as an alternative. You can cancel Pro at any time and keep it until the end of the paid period.",
  },
];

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
          className="group/toggle flex w-full items-center justify-between gap-6 rounded-[20px] pl-4 text-start text-[17px] font-medium tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:pl-5 sm:text-[19px]"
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
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section id="faq" aria-labelledby="faq-title" className="relative py-24 sm:py-32">
      <div className={cx(CONTAINER, "grid gap-12 lg:grid-cols-12 lg:gap-10")}>
        <div className="lg:col-span-5">
          <RevealText
            as="h2"
            id="faq-title"
            className={cx(TITLE, "max-w-[12ch]")}
            segments={["Questions,", { text: "answered", muted: true }]}
          />
          <Reveal delay={0.1}>
            <p className={cx(LEAD, "mt-6 max-w-[24rem]")}>
              What parents ask before they make their first Story.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="relative mt-10 max-w-[26rem]">
            <NotchCard
              radius={32}
              notch={{ corner: "br", width: 76, height: 76, radius: 20, inner: 42 }}
              className="relative bg-ink p-7 text-ink-foreground"
            >
              <p className="font-display text-[22px] font-medium tracking-[-0.01em]">
                Still curious?
              </p>
              <p className="mt-2 max-w-[min(17rem,calc(100%-56px))] text-[14.5px] leading-snug text-ink-foreground/70">
                Write to us in French, English or Arabic and a person will reply.
              </p>
            </NotchCard>
            <a
              href="mailto:hello@storiesbook.ma"
              aria-label="Email the Stories Book team"
              className="absolute right-0 bottom-0 grid size-[68px] place-items-center rounded-full bg-sun text-[#14342a] transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95"
            >
              <ArrowUpRight className="size-5" />
            </a>
          </Reveal>
        </div>
        <div className="flex flex-col gap-2 lg:col-span-7">
          {QUESTIONS.map((item, index) => (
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
