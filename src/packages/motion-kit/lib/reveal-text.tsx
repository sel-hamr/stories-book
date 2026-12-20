import { motion, type Variants } from "motion/react";
import type { ReactElement } from "react";
import { EASE } from "./ease";
import { useReducedMotion } from "./reduced-motion";

export type TextSegment = string | { text: string; muted?: boolean } | ReactElement;

const LINE: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.035 } } };

const WORD: Variants = {
  hidden: { opacity: 0, y: "0.35em", filter: "blur(10px)" },
  shown: {
    opacity: 1,
    y: "0em",
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: EASE },
  },
};

interface RevealTextProps {
  id?: string;
  segments: TextSegment[];
  className?: string;
  as?: "p" | "h2";
}

const words = (text: string) => text.split(" ").filter(Boolean);

/** Reveals text word by word. Elements between the words (pills, images) take a turn too. */
export function RevealText({ id, segments, className, as = "p" }: RevealTextProps) {
  const reduced = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      id={id}
      variants={LINE}
      initial={!reduced && "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.4 }}
      className={className}
    >
      {segments.map((segment, index) => {
        if (typeof segment !== "string" && !("text" in segment)) {
          return (
            <motion.span
              key={segment.key ?? index}
              variants={WORD}
              className="inline-block indent-0 align-middle"
            >
              {segment}
            </motion.span>
          );
        }
        const { text, muted = false } = typeof segment === "string" ? { text: segment } : segment;
        return words(text).map((word, position) => (
          <span key={`${text}-${position}`} className="inline">
            <motion.span
              variants={WORD}
              className={`inline-block indent-0${muted ? " text-muted-foreground" : ""}`}
            >
              {word}
            </motion.span>{" "}
          </span>
        ));
      })}
    </Tag>
  );
}
