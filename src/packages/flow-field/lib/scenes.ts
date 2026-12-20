import { createImages, type Images, type Mode, type Sources } from "./images";

const CHANGE_MS = 1200;
const CHANGE_SMEAR = 0.35;

interface ScenesOptions {
  /** The colour mode an image must have loaded before it can show. */
  mode: () => Mode;
  /** Swap with no dissolve, for reduced motion. */
  instant: () => boolean;
  onChange: () => void;
  /** A change has finished: a good moment to load the other mode of the shown image. */
  onSettled: () => void;
}

function shows(images: Images | null, sources: Sources | null) {
  return (
    !!images &&
    !!sources &&
    images.sources.light === sources.light &&
    images.sources.dark === sources.dark &&
    images.sources.mask === sources.mask
  );
}

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * The image on show, the one it dissolves from during a change, and at most one more loading
 * in the wings. Outside a change only the shown image and the next one hold GPU memory.
 */
export function createScenes(gl: WebGL2RenderingContext, first: Sources, options: ScenesOptions) {
  const { mode, instant, onChange, onSettled } = options;
  let current = createImages(gl, first, onChange);
  let previous: Images | null = null;
  let waiting: Images | null = null;
  let target = first;
  let ahead: Sources | null = null;
  let changeAt = 0;
  let destroyed = false;

  const prepareAhead = () => {
    if (destroyed || previous || !ahead || shows(current, ahead) || shows(waiting, ahead)) return;
    // Never drop an image that a pending `show` is still waiting for.
    if (waiting && shows(waiting, target)) return;
    waiting?.destroy();
    waiting = createImages(gl, ahead, onChange);
    waiting.load(mode()).catch(() => undefined);
  };

  const finishChange = () => {
    previous?.destroy();
    previous = null;
    prepareAhead();
    onSettled();
  };

  return {
    get current() {
      return current;
    },
    get previous() {
      return previous;
    },
    /** Resolves once the first image can be drawn; rejects when it cannot load. */
    ready: () => current.load(mode()),
    /** Dissolve into these images once they have loaded. The latest call wins. */
    show(sources: Sources) {
      target = sources;
      if (shows(current, sources)) return;
      if (!shows(waiting, sources)) {
        waiting?.destroy();
        waiting = createImages(gl, sources, onChange);
      }
      const incoming = waiting;
      if (!incoming) return;
      Promise.all([incoming.load(mode()), incoming.maskLoaded]).then(
        () => {
          if (destroyed || incoming !== waiting || !shows(incoming, target)) return;
          waiting = null;
          // A change during a change starts again from the image now in front.
          previous?.destroy();
          previous = current;
          current = incoming;
          changeAt = instant() ? Number.NEGATIVE_INFINITY : performance.now();
          onChange();
        },
        () => {
          if (incoming !== waiting) return;
          incoming.destroy();
          waiting = null;
        },
      );
    },
    /** Load these images ahead of a `show`, once no change is running. */
    preload(sources: Sources | null) {
      ahead = sources;
      prepareAhead();
    },
    /** Make sure the shown and waiting images have this mode, e.g. after a theme switch. */
    loadMode(next: Mode) {
      current.load(next).catch(() => undefined);
      waiting?.load(next).catch(() => undefined);
    },
    /** `blend` runs 0..1 across a change; `swap` peaks halfway and adds a light smear. */
    progress(now: number) {
      if (!previous) return { blend: 1, swap: 0 };
      const t = Math.min(1, Math.max(0, (now - changeAt) / CHANGE_MS));
      if (t >= 1) {
        finishChange();
        return { blend: 1, swap: 0 };
      }
      return { blend: easeInOut(t), swap: CHANGE_SMEAR * Math.sin(Math.PI * t) };
    },
    destroy() {
      destroyed = true;
      for (const images of new Set([current, previous, waiting])) images?.destroy();
    },
  };
}

export type Scenes = ReturnType<typeof createScenes>;
