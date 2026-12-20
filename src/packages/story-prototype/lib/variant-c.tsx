// PROTOTYPE (throwaway) Variant C: mobile-first, full-bleed dark screens; tap-to-flip reader with text over the image.
import { AVATAR, type Lang, PAGES, pageImage, SAMPLE_PHOTO, T, TITLE } from "./data";
import type { Flow } from "./use-flow";

export function VariantC({ f, lang }: { f: Flow; lang: Lang }) {
  const t = T[lang];
  return (
    <div className="grid min-h-screen place-items-center bg-neutral-900 p-4">
      <div className="relative h-[780px] max-h-[92vh] w-[400px] overflow-hidden rounded-[2.5rem] bg-indigo-950 text-white shadow-2xl ring-8 ring-black">
        {f.step === "upload" && (
          <Screen>
            <p className="text-sm text-indigo-300">{TITLE[lang]}</p>
            <h1 className="mt-2 text-3xl font-black">{t.upload}</h1>
            <label className="relative mx-auto mt-10 grid size-56 cursor-pointer place-items-center rounded-full bg-indigo-800 ring-4 ring-indigo-500/40">
              {f.photo ? (
                <img src={f.photo} alt="" className="size-full rounded-full object-cover" />
              ) : (
                <span className="text-5xl">📷</span>
              )}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => f.pickFile(e.target.files?.[0])}
              />
            </label>
            <button
              type="button"
              onClick={() => f.setPhoto(SAMPLE_PHOTO)}
              className="mx-auto mt-4 block text-sm text-indigo-300"
            >
              {t.useSample}
            </button>
            <p className="mt-6 text-xs text-indigo-300">🔒 {t.uploadHint}</p>
            <label className="mt-3 flex gap-2 text-xs">
              <input
                type="checkbox"
                checked={f.consent}
                onChange={(e) => f.setConsent(e.target.checked)}
              />
              {t.consent}
            </label>
            <Bottom disabled={!f.photo || !f.consent} onClick={() => f.go("avatar")}>
              {t.next}
            </Bottom>
          </Screen>
        )}

        {f.step === "avatar" && (
          <Screen>
            <h1 className="text-3xl font-black">{t.avatar}</h1>
            <div className="relative mx-auto mt-12 size-64">
              <img
                src={f.photo ?? SAMPLE_PHOTO}
                alt=""
                className={`absolute inset-0 size-full rounded-full object-cover transition-all duration-1000 ${f.avatarReady ? "scale-50 opacity-0 blur-xl" : ""}`}
              />
              <img
                src={AVATAR}
                alt=""
                className={`absolute inset-0 size-full rounded-full bg-pink-200 transition-all duration-1000 ${f.avatarReady ? "" : "scale-75 opacity-0"}`}
              />
            </div>
            <p className="mt-6 text-center text-indigo-200">
              {f.avatarReady ? `${t.avatarHint} · ${t.photoDeleted} ✓` : "✨ ✨ ✨"}
            </p>
            <Bottom disabled={!f.avatarReady} onClick={() => f.go("wait")}>
              {t.generate}
              <span className="block text-xs font-normal opacity-70">{t.credits}</span>
            </Bottom>
          </Screen>
        )}

        {f.step === "wait" && (
          <Screen>
            <div className="mt-16 flex justify-center">
              <div className="relative size-48">
                <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="#312e81" strokeWidth="6" />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={283}
                    strokeDashoffset={283 - (283 * f.ready) / f.total}
                    className="transition-all"
                  />
                </svg>
                <img src={AVATAR} alt="" className="absolute inset-6 rounded-full bg-pink-200" />
              </div>
            </div>
            <h1 className="mt-8 text-center text-2xl font-black">{f.done ? t.ready : t.wait}</h1>
            <p className="mt-2 text-center text-sm text-indigo-300">
              {t.page} {f.ready} {t.of} {f.total}
            </p>
            <p className="mt-6 text-center text-xs text-indigo-300">{t.waitHint}</p>
            {f.done ? (
              <Bottom onClick={() => f.go("read")}>{t.read}</Bottom>
            ) : (
              <Bottom onClick={() => {}} ghost>
                🔔 {t.leave}
              </Bottom>
            )}
          </Screen>
        )}

        {f.step === "read" && (
          <div className="absolute inset-0">
            <img src={pageImage(f.page, 400, 780)} alt="" className="size-full object-cover" />
            <div className="absolute inset-x-0 top-0 flex gap-1 p-3">
              {PAGES[lang].map((_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded ${i <= f.page ? "bg-white" : "bg-white/30"}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={f.restart}
              className="absolute end-4 top-6 text-xl"
              aria-label={T[lang].restart}
            >
              ✕
            </button>
            <button
              type="button"
              aria-label="prev"
              onClick={() => f.setPage(f.page - 1)}
              className="absolute inset-y-0 start-0 w-1/3"
            />
            <button
              type="button"
              aria-label="next"
              onClick={() => f.setPage(f.page + 1)}
              className="absolute inset-y-0 end-0 w-2/3"
            />
            <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-6 pt-24 text-xl font-semibold leading-relaxed">
              {PAGES[lang][f.page]}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col p-8 pt-14">{children}</div>;
}

function Bottom(p: {
  children: React.ReactNode;
  disabled?: boolean;
  ghost?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={p.disabled}
      onClick={p.onClick}
      className={`mt-auto w-full rounded-2xl py-4 text-lg font-bold disabled:opacity-30 ${p.ghost ? "bg-white/10" : "bg-amber-400 text-indigo-950"}`}
    >
      {p.children}
    </button>
  );
}
