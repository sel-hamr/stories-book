import {
  type MotionValue,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef } from "react";
import { EASE, Reveal, useReducedMotion } from "../../motion-kit/index";
import { CONTAINER, cx, LensPicture } from "../../ui/index";

interface CasePiece {
  /** Absent for the palette card. */
  name?: string;
  className: string;
  /** How far it moves with the pointer and the scroll. */
  depth: number;
}

interface Case {
  word: string;
  title: string;
  body: [string, string];
  pieces: CasePiece[];
}

const CASES: Case[] = [
  {
    word: "Bedtime.",
    title: "Calm pages for the last minutes of the day",
    body: ["Short sentences, soft pictures", "and an ending that winds down."],
    pieces: [
      { name: "glow-book", className: "left-0 top-0 aspect-square w-[34%]", depth: 1.4 },
      { name: "bedtime", className: "left-[40%] top-[14%] aspect-[4/5] w-[52%]", depth: 0.6 },
    ],
  },
  {
    word: "Adventure.",
    title: "Quests where they lead the way",
    body: ["Forests, oceans and faraway planets,", "with your child solving every riddle."],
    pieces: [
      { name: "lantern", className: "left-[18%] top-[6%] aspect-[3/4] w-[58%]", depth: 0.5 },
      { name: "picture-book", className: "left-0 top-[58%] aspect-[4/3] w-[36%]", depth: 1.6 },
    ],
  },
  {
    word: "Funny.",
    title: "Giggles on every page",
    body: ["Silly mix-ups and talking animals", "that make reading time the best time."],
    pieces: [
      { name: "giggles", className: "right-0 top-0 aspect-square w-[60%]", depth: 0.7 },
      { className: "left-[4%] top-[48%] w-[44%]", depth: 1.5 },
    ],
  },
];

const PALETTE = ["#ffd475", "#f2643c", "#5ec363", "#b28afd", "#5094ff"];
interface PieceProps {
  piece: CasePiece;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  drift: MotionValue<number>;
}

function Piece({ piece, pointerX, pointerY, drift }: PieceProps) {
  const reduced = useReducedMotion();
  const x = useTransform(pointerX, (value) => (reduced ? 0 : -(value * piece.depth * 22)));
  const y = useTransform([pointerY, drift], ([pointer, scroll]: number[]) =>
    reduced ? 0 : -(pointer * piece.depth * 16) + scroll * piece.depth,
  );
  return (
    <motion.div style={{ x, y }} className={cx("absolute", piece.className)}>
      {piece.name ? (
        <LensPicture
          name={piece.name}
          sizes="(min-width: 1024px) 18vw, 45vw"
          lens={120}
          soft={1.5}
          className="relative [aspect-ratio:inherit] size-full rounded-[22px] [clip-path:inset(0_round_22px)]"
        />
      ) : (
        <div className="rounded-[22px] bg-muted p-3 pb-4">
          <div className="flex gap-1.5">
            {PALETTE.map((color) => (
              <span
                key={color}
                className="aspect-square flex-1 rounded-full ring-1 ring-foreground/10 ring-inset"
                style={{ background: color }}
              />
            ))}
          </div>
          <p className="mt-4 px-1 text-[12px] text-muted-foreground">Tone: funny</p>
        </div>
      )}
    </motion.div>
  );
}

export function UseCases() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const pointerX = useSpring(targetX, { stiffness: 60, damping: 18 });
  const pointerY = useSpring(targetY, { stiffness: 60, damping: 18 });
  const { scrollYProgress: progress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const drift = useTransform(progress, [0, 1], [50, -50]);
  return (
    <section
      ref={sectionRef}
      id="tones"
      aria-labelledby="tones-title"
      onPointerMove={(event) => {
        if (event.pointerType === "mouse") {
          targetX.set(event.clientX / window.innerWidth - 0.5);
          targetY.set(event.clientY / window.innerHeight - 0.5);
        }
      }}
      onPointerLeave={() => {
        targetX.set(0);
        targetY.set(0);
      }}
      className="relative overflow-hidden py-24 sm:py-36"
    >
      <div className={CONTAINER}>
        <h2 id="tones-title" className="sr-only">
          Pick the Tone of the Story
        </h2>
        <div className="grid gap-16 md:grid-cols-3 md:gap-8">
          {CASES.map((item, index) => (
            <div key={item.word} className="@container flex flex-col">
              <motion.p
                aria-hidden
                initial={!reduced && { opacity: 0, y: "30%", filter: "blur(16px)" }}
                whileInView={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 1.2, delay: 0.12 * index, ease: EASE }}
                className={cx(
                  "font-display text-[length:min(19cqi,120px)] leading-[0.95] font-medium tracking-[-0.035em] whitespace-nowrap",
                  index === 1 && "md:text-center",
                  index === 2 && "md:text-right",
                )}
              >
                {item.word}
              </motion.p>
              <div className="relative mt-10 aspect-square w-full max-md:max-h-[640px] md:mt-16 md:aspect-auto md:h-[clamp(300px,30vw,440px)]">
                {item.pieces.map((piece, pieceIndex) => (
                  <Piece
                    key={`${item.word}-${pieceIndex}`}
                    piece={piece}
                    pointerX={pointerX}
                    pointerY={pointerY}
                    drift={drift}
                  />
                ))}
              </div>
              <Reveal
                delay={0.1 + 0.08 * index}
                className={cx(
                  "mt-6 max-w-[22rem]",
                  index === 1 && "md:mx-auto md:text-center",
                  index === 2 && "md:ml-auto md:text-right",
                )}
              >
                <h3 className="text-[20px] font-medium tracking-[-0.015em]">{item.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-balance text-muted-foreground">
                  {item.body[0]} <span className="lg:block">{item.body[1]}</span>
                </p>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
