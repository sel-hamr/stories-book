"use client";

import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE } from "../../motion-kit/index";
import { Picture } from "../../ui/index";
import { createLiquid, type Liquid, type LiquidFrame } from "./liquid-gl";

// Widths available in public/media/img as `<name>-<width>.webp`.
const WIDTHS = [640, 750, 828, 1080, 1200, 1600, 1920, 2400];
// The widest photo in the set is 3:2; a cover crop of it is this many card heights wide.
const WIDEST = 1.51;
const CHANGE = { duration: 2.5, ease: [0.5, 0, 0.2, 1] as const };
const FADE = { duration: 0.35, ease: "linear" as const };

/** Device pixels per CSS pixel: sharp, but at most ~2.6 million pixels per frame. */
const pixelRatio = (width: number, height: number) =>
  Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (width * height)));

/** The narrowest file that stays sharp across a card of this size. */
function fileWidth(width: number, height: number, ratio: number) {
  const needed = Math.max(width, height * WIDEST) * ratio;
  return WIDTHS.find((w) => w >= needed) ?? WIDTHS[WIDTHS.length - 1];
}

interface LiquidPhotosProps {
  names: string[];
  index: number;
  /** 1 when the carousel moved forward, -1 when it went back. */
  direction: 1 | -1;
  reduced: boolean;
  sizes: string;
}

/**
 * Photos that change by melting: the old one runs off the card as liquid and uncovers the next.
 * Without WebGL2, and until the first photo is on the GPU, they crossfade instead.
 */
export function LiquidPhotos({ names, index, direction, reduced, sizes }: LiquidPhotosProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const liquid = useRef<Liquid | null>(null);
  const frame = useRef<LiquidFrame>({
    from: index,
    to: index,
    progress: 1,
    dir: 1,
    seed: 0,
    fade: false,
  });
  // Read by the change below, which should run when the photo changes and not when these do.
  const latest = useRef({ direction, reduced });
  useEffect(() => {
    latest.current = { direction, reduced };
  }, [direction, reduced]);
  const progress = useMotionValue(1);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let request = 0;
    const draw = () => liquid.current?.draw(frame.current);
    const drawSoon = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(draw);
    };
    const engine = createLiquid(element, {
      onLoad: (at) => {
        if (at === frame.current.to) setStatus((now) => (now === "loading" ? "ready" : now));
        drawSoon();
      },
      onLost: () => setStatus("failed"),
    });
    if (!engine) {
      setStatus("failed");
      return;
    }
    liquid.current = engine;
    let loaded = 0;
    const fit = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      const ratio = pixelRatio(width, height);
      engine.resize(Math.round(width * ratio), Math.round(height * ratio));
      // Only ever grow: a sharper file already loaded is never swapped for a softer one.
      const file = fileWidth(width, height, ratio);
      if (file > loaded) {
        loaded = file;
        engine.load(names.map((name) => `/media/img/${name}-${file}.webp`));
      }
      // Resizing clears the canvas: redraw before the browser paints it empty.
      draw();
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    const stop = progress.on("change", (value) => {
      frame.current.progress = value;
      draw();
    });
    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      stop();
      engine.destroy();
      liquid.current = null;
    };
  }, [names, progress]);

  useEffect(() => {
    const now = frame.current;
    if (index === now.to) return;
    const { direction: dir, reduced: fade } = latest.current;
    // A change during a change starts again from the photo that was coming in.
    Object.assign(now, { from: now.to, to: index, dir, fade, seed: Math.random() * 100 });
    if (liquid.current?.loaded(index)) setStatus((was) => (was === "loading" ? "ready" : was));
    progress.set(0);
    const controls = animate(progress, 1, fade ? FADE : CHANGE);
    return () => controls.stop();
  }, [index, progress]);

  const ready = status === "ready";
  return (
    <>
      {!(ready && covered) && (
        <AnimatePresence initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 1.06, filter: "blur(12px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.8, delay: 0.2 } }}
            transition={{ duration: reduced ? 0 : 1.2, ease: EASE }}
            className="absolute inset-0"
          >
            <Picture name={names[index]} sizes={sizes} className="object-cover" />
          </motion.div>
        </AnimatePresence>
      )}
      <motion.canvas
        ref={canvas}
        aria-hidden
        initial={false}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.5 }}
        onAnimationComplete={() => setCovered(ready)}
        className="absolute inset-0 block size-full"
      />
    </>
  );
}
