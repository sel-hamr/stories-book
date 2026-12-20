import {
  type MotionValue,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef } from "react";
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

interface FeatureCard {
  tag: string;
  title: string;
  body: string;
  tone: "ink" | "image" | "soft";
  /** Image behind the card, for the `image` tone. */
  image?: string;
  /** 1 drops the card lower in the row and makes it drift further on scroll. */
  lift: 0 | 1;
}

const CARDS: FeatureCard[] = [
  {
    tag: "Generate",
    title: "Drafts from a single sentence",
    body: "Describe a feeling and get a spread of first directions in seconds.",
    tone: "ink",
    lift: 0,
  },
  {
    tag: "Direct",
    title: "Steer it in motion",
    body: "Drag light, depth and framing until the composition settles.",
    tone: "image",
    image: "trace",
    lift: 1,
  },
  {
    tag: "Refine",
    title: "Sharpen only what matters",
    body: "Bring any region into focus without losing the rest.",
    tone: "image",
    image: "burst",
    lift: 0,
  },
  {
    tag: "Deliver",
    title: "Ready for every channel",
    body: "Export stills, loops and layered files at native 4K.",
    tone: "soft",
    lift: 1,
  },
];

interface CardProps {
  card: FeatureCard;
  index: number;
  drift: MotionValue<number>;
}

function Card({ card, index, drift }: CardProps) {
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
              card.tone === "ink" && "bg-[#0d0e12] dark:bg-[#15171c]",
              card.tone === "soft" && "bg-muted",
              card.tone === "image" && "bg-[#0d0e12]",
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
                <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(8_9_12/0.82),rgb(8_9_12/0.1)_60%)]" />
              </>
            ) : null}
            {card.tone === "ink" ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgb(255_255_255/0.14)_1px,transparent_1.4px)] [mask-image:radial-gradient(120%_80%_at_80%_10%,black,transparent_70%)] [background-size:9px_9px] opacity-50"
              />
            ) : null}
            <span
              className={cx(
                "absolute top-4 left-4 rounded-full px-2.5 py-1 text-[12px] font-medium sm:top-5 sm:left-5 sm:px-3",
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
                  "block text-[16px] leading-[1.12] font-medium tracking-[-0.025em] text-balance sm:text-[22px] sm:tracking-[-0.03em]",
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
            href="#studio"
            aria-label={`${card.tag}: see it in the studio`}
            className="absolute top-0 right-0 grid size-14 place-items-center rounded-full bg-foreground text-background transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95"
          >
            <ArrowUpRight />
          </a>
        </motion.article>
      </Reveal>
    </motion.div>
  );
}

export function Statement() {
  const gridRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: progress } = useScroll({
    target: gridRef,
    offset: ["start end", "end start"],
  });
  const drift = useTransform(progress, [0, 1], [70, -70]);
  return (
    <section id="model" aria-labelledby="model-title" className="relative py-28 sm:py-36 lg:py-44">
      <div className={CONTAINER}>
        <div className="mx-auto max-w-[1180px] text-center">
          <h2 id="model-title" className="sr-only">
            The model
          </h2>
          <RevealText
            className="text-[clamp(36px,5.6vw,88px)] leading-[1.04] font-medium tracking-[-0.045em] text-balance"
            segments={[
              "Softfocus is a design model for people who think in",
              <Pill key="p1" name="ember" />,
              "drafts.",
              { text: "Describe a feeling, steer it in", muted: true },
              <Pill key="p2" name="trails" />,
              { text: "motion.", muted: true },
            ]}
          />
          <Reveal delay={0.2} className="mx-auto mt-10 max-w-[26rem]">
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Trained on licensed imagery and built for teams that ship visual work every week, from
              first sketch to final frame.
            </p>
          </Reveal>
        </div>
        <div
          ref={gridRef}
          className="mt-20 grid grid-cols-2 gap-2 sm:mt-28 sm:gap-3 lg:grid-cols-4"
        >
          {CARDS.map((card, index) => (
            <Card key={card.tag} card={card} index={index} drift={drift} />
          ))}
        </div>
      </div>
    </section>
  );
}
