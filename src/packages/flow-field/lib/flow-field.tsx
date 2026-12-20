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
  sources: Sources;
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
export function FlowField({ sources, fit, intro = true, className }: FlowFieldProps) {
  const host = useRef<HTMLDivElement>(null);
  const renderer = useRef<Renderer | null>(null);
  const reduced = useReducedMotion();
  const { mode } = useColorMode();
  const [failed, setFailed] = useState(false);
  // Only the values from mount matter: the effect below runs once and setters handle changes.
  const initial = useRef({ sources, fit, intro, reduced });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const { sources, fit, intro, reduced } = initial.current;

    const mount = () => {
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 size-full";
      element.appendChild(canvas);
      const created = createRenderer(canvas, {
        sources,
        dark: document.documentElement.classList.contains("dark"),
        fit: fit ?? defaultFit(),
        reducedMotion: reduced,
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

  return (
    <div
      ref={host}
      aria-hidden
      data-failed={failed || undefined}
      className={cx("pointer-events-none absolute inset-0", className)}
    />
  );
}
