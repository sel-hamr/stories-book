// PROTOTYPE (throwaway): in-memory flow state shared by every variant. Generation is faked with timers.
import { useEffect, useState } from "react";
import { type Lang, PAGES, type Step } from "./data";

export type Flow = ReturnType<typeof useFlow>;

export function useFlow(lang: Lang) {
  const [step, setStep] = useState<Step>("upload");
  const [photo, setPhoto] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [avatarReady, setAvatarReady] = useState(false);
  const [ready, setReady] = useState(0); // pages generated so far
  const [page, setPage] = useState(0);
  const total = PAGES[lang].length;

  // Avatar derivation: ~1.5s, then the photo is "deleted".
  useEffect(() => {
    if (step !== "avatar") return;
    const t = setTimeout(() => setAvatarReady(true), 1500);
    return () => clearTimeout(t);
  }, [step]);

  // Background generation: one page every ~0.9s.
  useEffect(() => {
    if (step !== "wait") return;
    const t = setInterval(() => setReady((r) => (r >= total ? r : r + 1)), 900);
    return () => clearInterval(t);
  }, [step, total]);

  const pickFile = (f: File | undefined) => f && setPhoto(URL.createObjectURL(f));

  return {
    step,
    go: (s: Step) => {
      if (s === "avatar") setAvatarReady(false);
      if (s === "wait") setReady(0);
      setStep(s);
    },
    photo,
    setPhoto,
    pickFile,
    consent,
    setConsent,
    avatarReady,
    ready,
    total,
    done: ready >= total,
    page,
    setPage: (p: number) => setPage(Math.max(0, Math.min(total - 1, p))),
    restart: () => {
      setStep("upload");
      setPhoto(null);
      setConsent(false);
      setPage(0);
    },
  };
}
