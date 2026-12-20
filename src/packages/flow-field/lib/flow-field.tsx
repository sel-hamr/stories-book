import { useEffect, useRef, useState } from "react";
import { useColorMode } from "../../color-mode/index";
import { startIntro, useReducedMotion } from "../../motion-kit/index";
import { cx } from "../../ui/index";
import type { Sources } from "./images";
import { createRenderer, type Fit, type Renderer } from "./renderer";

const PORTRAIT = "(max-aspect-ratio: 1/1)";
const INTRO_FALLBACK_MS = 2500;

function defaultFit(): Fit {
  return { focus: [0.5, 0.5], zoom: window.matchMedia(PORTRAIT).matches ? 0.86 : 1 };
}

interface FlowFieldProps {
  /** May change after mount: the field then dissolves into the new image once it has loaded. */
  sources: Sources;
  /** The image likely to be shown next, loaded ahead so the change starts without a wait. */
  next?: Sources;
  /** Crop of the image. Defaults to a centred cover that backs off on portrait screens. */
  fit?: Fit;
  /** Play the opening smear and start the page's entrance. Otherwise load when nearly in view. */
  intro?: boolean;
  className?: string;
}

/**
 * Fills its positioned parent. A sibling with `data-fade-into` marks where the image dissolves
 * into its floor colour. When WebGL is unavailable the element gets `data-failed`, so a parent
 * can show a plain image with `group-has-[[data-failed]]`.
 */
export function FlowField({ sources, next, fit, intro = true, className }: FlowFieldProps) {
  const host = useRef<HTMLDivElement>(null);
  const renderer = useRef<Renderer | null>(null);
  const reduced = useReducedMotion();
  const { mode } = useColorMode();
  const [failed, setFailed] = useState(false);
  // The effect below runs once; setters handle later changes, and `initial` follows the latest
  // values so a renderer mounted late (when scrolled near) starts from them.
  const initial = useRef({ sources, next, fit, intro, reduced });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const { fit, intro } = initial.current;

    const mount = () => {
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 size-full";
      element.appendChild(canvas);
      const created = createRenderer(canvas, {
        sources: initial.current.sources,
        dark: document.documentElement.classList.contains("dark"),
        fit: fit ?? defaultFit(),
        reducedMotion: initial.current.reduced,
        intro,
      });
      renderer.current = created;
      if (!created) {
        canvas.remove();
        const request = requestAnimationFrame(() => {
          setFailed(true);
          startIntro();
        });
        return () => cancelAnimationFrame(request);
      }

      created.ready.then(
        () => {
          created.setSources(initial.current.sources);
          created.preload(initial.current.next ?? null);
          if (!intro) return;
          created.startIntro(performance.now());
          startIntro();
        },
        () => {
          canvas.remove();
          setFailed(true);
          startIntro();
        },
      );
      // Never leave the page blank behind a slow image.
      const fallback = window.setTimeout(() => {
        if (intro) startIntro();
      }, INTRO_FALLBACK_MS);

      const portrait = window.matchMedia(PORTRAIT);
      const refit = () => {
        if (!fit) created.setFit(defaultFit());
      };
      portrait.addEventListener("change", refit);

      const fadeInto = element.parentElement?.querySelector("[data-fade-into]");
      const placeFade = () => {
        if (!fadeInto) return;
        const frame = element.getBoundingClientRect();
        const target = fadeInto.getBoundingClientRect();
        const top = target.top - frame.top;
        const height = Math.min(target.bottom, frame.bottom) - target.top;
        created.setFade(top - 0.35 * height, top + 0.62 * height);
      };
      placeFade();
      const observer = new ResizeObserver(placeFade);
      observer.observe(element);
      if (fadeInto) observer.observe(fadeInto);

      return () => {
        window.clearTimeout(fallback);
        observer.disconnect();
        portrait.removeEventListener("change", refit);
        created.destroy();
        canvas.remove();
        renderer.current = null;
      };
    };

    if (intro) return mount();
    let unmount: (() => void) | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (unmount || !entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        unmount = mount();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      unmount?.();
    };
  }, []);

  useEffect(() => {
    initial.current.reduced = reduced;
    renderer.current?.setReducedMotion(reduced);
  }, [reduced]);

  useEffect(() => {
    renderer.current?.setDark(mode === "dark");
  }, [mode]);

  // Compare by URL so callers may pass fresh objects each render.
  const { light, dark, mask } = sources;
  const { light: nextLight, dark: nextDark, mask: nextMask } = next ?? {};
  useEffect(() => {
    const current = { light, dark, mask };
    initial.current.sources = current;
    renderer.current?.setSources(current);
  }, [light, dark, mask]);

  useEffect(() => {
    const ahead =
      nextLight && nextDark && nextMask
        ? { light: nextLight, dark: nextDark, mask: nextMask }
        : null;
    initial.current.next = ahead ?? undefined;
    renderer.current?.preload(ahead);
  }, [nextLight, nextDark, nextMask]);

  return (
    <div
      ref={host}
      aria-hidden
      data-failed={failed || undefined}
      className={cx("pointer-events-none absolute inset-0", className)}
    />
  );
}
