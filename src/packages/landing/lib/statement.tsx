import {
  type MotionValue,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { Reveal, RevealText, useReducedMotion } from "../../motion-kit/index";
import { ArrowUpRight, CONTAINER, cx, LensPicture, NotchCard, Picture } from "../../ui/index";

/** A soft, glossy capsule of an image set inside a line of text. */
function Pill({ name }: { name: string }) {
  return (
    <span className="relative mx-[0.12em] inline-block h-[0.74em] w-[1.9em] overflow-hidden rounded-full align-[-0.06em]">
      <Picture
        name={name}
        sizes="120px"
        className="scale-x-150 object-cover blur-[2px] saturate-125"
      />
      <span className="absolute inset-x-[18%] top-[12%] h-[28%] rounded-full bg-white/40 blur-[2px]" />
    </span>
  );
}

interface FeatureCardLook {
  tone: "ink" | "image" | "soft";
  /** Image behind the card, for the `image` tone. */
  image?: string;
  /** 1 drops the card lower in the row and makes it drift further on scroll. */
  lift: 0 | 1;
}

// In the same order as `statement.cards` in the dictionaries.
const LOOKS: FeatureCardLook[] = [
  { tone: "ink", lift: 0 },
  { tone: "image", image: "languages", lift: 1 },
  { tone: "image", image: "together", lift: 0 },
  { tone: "soft", lift: 1 },
];

type FeatureCard = FeatureCardLook & { tag: string; title: string; body: string };

interface CardProps {
  card: FeatureCard;
  index: number;
  drift: MotionValue<number>;
}

function Card({ card, index, drift }: CardProps) {
  const { statement } = useMessages();
  const reduced = useReducedMotion();
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 140, damping: 18 });
  const rotateY = useSpring(tiltY, { stiffness: 140, damping: 18 });
  const y = useTransform(drift, (value) => (reduced ? 0 : value * (card.lift ? 1.6 : 0.6)));
  const onDark = card.tone !== "soft";
  return (
    <motion.div
      style={{ y }}
      className={cx("[perspective:1200px]", card.lift === 1 && "sm:mt-[34%]")}
    >
      <Reveal delay={0.08 * index} y={40}>
        <motion.article
          onPointerMove={(event) => {
            if (reduced || event.pointerType !== "mouse") return;
            const rect = event.currentTarget.getBoundingClientRect();
            tiltY.set(((event.clientX - rect.left) / rect.width - 0.5) * 7);
            tiltX.set(-(7 * ((event.clientY - rect.top) / rect.height - 0.5)));
          }}
          onPointerLeave={() => {
            tiltX.set(0);
            tiltY.set(0);
          }}
          style={{ rotateX, rotateY }}
          className="group relative aspect-[3/4] sm:aspect-[4/5]"
        >
          <NotchCard
            radius={28}
            notch={{ corner: "tr", width: 64, height: 64, radius: 18, inner: 36 }}
            className={cx(
              "absolute inset-0",
              card.tone === "ink" && "bg-ink",
              card.tone === "soft" && "bg-muted",
              card.tone === "image" && "bg-[#0b1d16]",
            )}
          >
            {card.image ? (
              <>
                <LensPicture
                  name={card.image}
                  sizes="(min-width: 1024px) 24vw, 50vw"
                  className="absolute inset-0"
                  imageClassName="scale-110 transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100"
                />
                <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(8_26_19/0.84),rgb(8_26_19/0.1)_60%)]" />
              </>
            ) : null}
            {card.tone === "ink" ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgb(255_212_117/0.28)_1px,transparent_1.4px)] [mask-image:radial-gradient(120%_80%_at_80%_10%,black,transparent_70%)] [background-size:9px_9px] opacity-50"
              />
            ) : null}
            <span
              className={cx(
                "absolute start-4 top-4 rounded-full px-2.5 py-1 text-[12px] font-medium sm:start-5 sm:top-5 sm:px-3",
                onDark
                  ? "bg-white/12 text-white backdrop-blur-md"
                  : "bg-foreground/[0.06] text-foreground",
              )}
            >
              {card.tag}
            </span>
            <span className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
              <span
                className={cx(
                  "block font-display text-[17px] leading-[1.12] font-medium tracking-[-0.015em] text-balance sm:text-[23px] sm:tracking-[-0.02em]",
                  onDark ? "text-white" : "text-foreground",
                )}
              >
                {card.title}
              </span>
              <span
                className={cx(
                  "mt-2 hidden max-w-[17rem] text-[13.5px] leading-snug sm:block",
                  onDark ? "text-white/65" : "text-muted-foreground",
                )}
              >
                {card.body}
              </span>
            </span>
          </NotchCard>
          <a
            href="#how-it-works"
            aria-label={format(statement.cardLink, { tag: card.tag })}
            className="absolute end-0 top-0 grid size-14 place-items-center rounded-full bg-foreground text-background transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-45 rtl:group-hover:-rotate-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95"
          >
            <ArrowUpRight />
          </a>
        </motion.article>
      </Reveal>
    </motion.div>
  );
}

export function Statement() {
  const { statement } = useMessages();
  const cards = statement.cards.map((text, index) => ({ ...LOOKS[index], ...text }));
  const gridRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: progress } = useScroll({
    target: gridRef,
    offset: ["start end", "end start"],
  });
  const drift = useTransform(progress, [0, 1], [70, -70]);
  return (
    <section
      id="story"
      aria-labelledby="story-title"
      className="relative pt-10 pb-28 sm:pt-14 sm:pb-36 lg:pt-16 lg:pb-44"
    >
      <div className={CONTAINER}>
        <div className="mx-auto max-w-[1280px] text-center">
          <h2 id="story-title" className="sr-only">
            {statement.title}
          </h2>
          <RevealText
            className="font-display text-[clamp(30px,4.4vw,72px)] leading-[1.08] font-medium tracking-[-0.03em] text-balance"
            segments={[
              statement.lineStart,
              <Pill key="p1" name="pill-lantern" />,
              statement.lineLantern,
              { text: statement.lineMuted, muted: true },
              <Pill key="p2" name="pill-stars" />,
              { text: statement.lineStars, muted: true },
            ]}
          />
          <Reveal delay={0.2} className="mx-auto mt-10 max-w-[28rem]">
            <p className="text-[15.5px] leading-relaxed text-muted-foreground">{statement.lead}</p>
          </Reveal>
        </div>
        <div
          ref={gridRef}
          className="mt-20 grid grid-cols-2 gap-2 sm:mt-28 sm:gap-3 lg:grid-cols-4"
        >
          {cards.map((card, index) => (
            <Card key={card.tag} card={card} index={index} drift={drift} />
          ))}
        </div>
      </div>
    </section>
  );
}
