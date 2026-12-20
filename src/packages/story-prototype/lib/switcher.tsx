// PROTOTYPE (throwaway): floating bar to flip variants and story language. Dev builds only.
import { useEffect } from "react";
import { LANGS, type Lang } from "./data";

type Props = {
  variants: { key: string; name: string }[];
  current: string;
  lang: Lang;
  onVariant: (k: string) => void;
  onLang: (l: Lang) => void;
};

export function PrototypeSwitcher({ variants, current, lang, onVariant, onLang }: Props) {
  const i = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  );
  const cycle = (d: number) => onVariant(variants[(i + d + variants.length) % variants.length].key);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el?.matches("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft" && e.altKey) cycle(-1);
      if (e.key === "ArrowRight" && e.altKey) cycle(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;
  return (
    <div
      dir="ltr"
      className="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-3 rounded-full bg-black px-4 py-2 font-mono text-xs text-white shadow-2xl ring-2 ring-fuchsia-500"
    >
      <button type="button" onClick={() => cycle(-1)} className="px-1 hover:text-fuchsia-300">
        ←
      </button>
      <span>
        {variants[i].key} ({variants[i].name})
      </span>
      <button type="button" onClick={() => cycle(1)} className="px-1 hover:text-fuchsia-300">
        →
      </button>
      <span className="opacity-40">|</span>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onLang(l)}
          className={l === lang ? "text-fuchsia-300 underline" : "opacity-60 hover:opacity-100"}
        >
          {l.toUpperCase()}
        </button>
      ))}
      <span className="opacity-40">alt+←/→</span>
    </div>
  );
}
