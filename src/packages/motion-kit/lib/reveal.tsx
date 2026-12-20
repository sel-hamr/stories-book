import { motion } from "motion/react";
import type { ReactNode } from "react";
import { EASE } from "./ease";
import { useReducedMotion } from "./reduced-motion";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  blur?: number;
  className?: string;
  amount?: number;
}

/** Rises and sharpens into place the first time it enters the viewport. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  blur = 10,
  className,
  amount = 0.3,
}: RevealProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={!reduced && { opacity: 0, y, filter: `blur(${blur}px)` }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount }}
      transition={{ duration: 1.1, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
