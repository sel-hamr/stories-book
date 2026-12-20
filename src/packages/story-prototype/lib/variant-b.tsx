// PROTOTYPE (throwaway) Variant B: split workspace (controls sidebar + live book) and a vertical-scroll reader.
import { AVATAR, type Lang, PAGES, pageImage, SAMPLE_PHOTO, T, TITLE } from "./data";
import type { Flow } from "./use-flow";

export function VariantB({ f, lang }: { f: Flow; lang: Lang }) {
  const t = T[lang];
  if (f.step === "read") return <ScrollReader f={f} lang={lang} />;
  return (
    <div className="grid min-h-screen bg-slate-100 text-slate-900 md:grid-cols-[360px_1fr]">
      <aside className="space-y-6 border-e border-slate-200 bg-white p-6">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          {TITLE[lang]}
        </h2>

        <section className={f.step === "upload" ? "" : "opacity-50"}>
          <h3 className="font-semibold">1. {t.upload}</h3>
          <p className="text-xs text-slate-500">{t.uploadHint}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="size-16 overflow-hidden rounded-lg bg-slate-100">
              {f.photo && !f.avatarReady && (
                <img src={f.photo} alt="" className="size-full object-cover" />
              )}
              {f.avatarReady && (
                <span className="grid size-full place-items-center text-[10px] text-green-600">
                  ✓ {t.photoDeleted}
                </span>
              )}
            </div>
            <div className="flex flex-col items-start gap-1 text-sm">
              <label className="cursor-pointer text-indigo-600">
                {t.choose}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => f.pickFile(e.target.files?.[0])}
                />
              </label>
              <button type="button" onClick={() => f.setPhoto(SAMPLE_PHOTO)} className="text-xs">
                {t.useSample}
              </button>
            </div>
          </div>
          <label className="mt-3 flex gap-2 text-xs">
            <input
              type="checkbox"
              checked={f.consent}
              onChange={(e) => f.setConsent(e.target.checked)}
            />
            {t.consent}
          </label>
          {f.step === "upload" && (
            <button
              type="button"
              disabled={!f.photo || !f.consent}
              onClick={() => f.go("avatar")}
              className="mt-3 w-full rounded-md bg-slate-900 py-2 text-sm text-white disabled:opacity-30"
            >
              {t.next}
            </button>
          )}
        </section>

        <section className={f.step === "avatar" ? "" : "opacity-50"}>
          <h3 className="font-semibold">2. {t.avatar}</h3>
          {f.step !== "upload" && (
            <div className="mt-3 flex items-center gap-3">
              <div className="grid size-20 place-items-center rounded-full bg-rose-100">
                {f.avatarReady ? (
                  <img src={AVATAR} alt="" className="size-18" />
                ) : (
                  <span className="size-6 animate-spin rounded-full border-2 border-rose-400 border-t-transparent" />
                )}
              </div>
              <p className="text-xs text-slate-500">{t.avatarHint}</p>
            </div>
          )}
          {f.step === "avatar" && (
            <button
              type="button"
              disabled={!f.avatarReady}
              onClick={() => f.go("wait")}
              className="mt-3 w-full rounded-md bg-indigo-600 py-2 text-sm text-white disabled:opacity-30"
            >
              {t.generate} <span className="opacity-70">· {t.credits}</span>
            </button>
          )}
        </section>

        <section className={f.step === "wait" ? "" : "opacity-50"}>
          <h3 className="font-semibold">3. {f.done ? t.ready : t.wait}</h3>
          {f.step === "wait" && (
            <>
              <p className="text-xs text-slate-500">{t.waitHint}</p>
              {f.done && (
                <button
                  type="button"
                  onClick={() => f.go("read")}
                  className="mt-3 w-full rounded-md bg-green-600 py-2 text-sm text-white"
                >
                  {t.read}
                </button>
              )}
            </>
          )}
        </section>
      </aside>

      <main className="p-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {PAGES[lang].map((text, i) => {
            const shown = f.step === "wait" && i < f.ready;
            const next = f.step === "wait" && i === f.ready;
            return (
              <figure
                key={i}
                className={`overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 ${next ? "ring-2 ring-indigo-400" : ""}`}
              >
                <div className="aspect-[4/3] bg-slate-200">
                  {shown ? (
                    <img src={pageImage(i, 400, 300)} alt="" className="size-full object-cover" />
                  ) : (
                    <div
                      className={`size-full ${next ? "animate-pulse bg-indigo-100" : "bg-[repeating-linear-gradient(45deg,#e2e8f0_0_8px,#f1f5f9_8px_16px)]"}`}
                    />
                  )}
                </div>
                <figcaption className="h-16 p-2 text-xs text-slate-600">
                  {shown ? text : `${t.page} ${i + 1}`}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </main>
    </div>
  );
}

function ScrollReader({ f, lang }: { f: Flow; lang: Lang }) {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/90 px-6 py-3 backdrop-blur">
        <h1 className="font-semibold">{TITLE[lang]}</h1>
        <button type="button" onClick={f.restart} className="text-sm text-indigo-600">
          {T[lang].restart}
        </button>
      </header>
      {PAGES[lang].map((text, i) => (
        <section key={i} className="mx-auto max-w-2xl px-6 py-10">
          <img src={pageImage(i)} alt="" className="w-full rounded-2xl" />
          <p className="mt-6 text-xl leading-loose">{text}</p>
          <p className="mt-2 text-xs text-slate-400">{i + 1}</p>
        </section>
      ))}
    </div>
  );
}
