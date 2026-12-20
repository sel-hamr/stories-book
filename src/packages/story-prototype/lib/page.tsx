// PROTOTYPE (throwaway): three variants of Story creation + reading, switchable via ?variant=A|B|C&lang=en|fr|ar
// on the throwaway route /prototype/story. No API calls, no real child photos.
import { useEffect, useState } from "react";
import { dirOf, LANGS, type Lang } from "./data";
import { PrototypeSwitcher } from "./switcher";
import { useFlow } from "./use-flow";
import { VariantA } from "./variant-a";
import { VariantB } from "./variant-b";
import { VariantC } from "./variant-c";

const VARIANTS = [
  { key: "A", name: "Wizard + book spread" },
  { key: "B", name: "Workspace + scroll reader" },
  { key: "C", name: "Mobile full-bleed" },
];

function readParams() {
  const p = new URLSearchParams(location.search);
  const lang = (p.get("lang") ?? "en") as Lang;
  return { variant: p.get("variant") ?? "A", lang: LANGS.includes(lang) ? lang : "en" };
}

export function StoryPrototypePage() {
  const [{ variant, lang }, setParams] = useState(readParams);
  const f = useFlow(lang);

  const update = (next: { variant?: string; lang?: Lang }) => {
    const p = new URLSearchParams(location.search);
    if (next.variant) p.set("variant", next.variant);
    if (next.lang) p.set("lang", next.lang);
    history.replaceState(null, "", `?${p}`);
    setParams(readParams());
  };

  useEffect(() => {
    document.documentElement.dir = dirOf(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <div dir={dirOf(lang)} style={lang === "ar" ? { fontFamily: "Tahoma, sans-serif" } : undefined}>
      {variant === "A" && <VariantA f={f} lang={lang} />}
      {variant === "B" && <VariantB f={f} lang={lang} />}
      {variant === "C" && <VariantC f={f} lang={lang} />}
      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        lang={lang}
        onVariant={(v) => update({ variant: v })}
        onLang={(l) => update({ lang: l })}
      />
    </div>
  );
}
