// PROTOTYPE (throwaway) Variant A: classic step wizard + open-book spread reader.
import { AVATAR, type Lang, PAGES, pageImage, SAMPLE_PHOTO, T, TITLE } from "./data";
import type { Flow } from "./use-flow";

const STEPS = ["upload", "avatar", "wait", "read"] as const;

export function VariantA({ f, lang }: { f: Flow; lang: Lang }) {
  const t = T[lang];
  const idx = STEPS.indexOf(f.step);
  return (
    <div className="min-h-screen bg-amber-50 px-4 py-10 text-stone-800">
      <ol className="mx-auto mb-8 flex max-w-xl items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span
              className={`grid size-8 place-items-center rounded-full text-sm font-bold ${i <= idx ? "bg-orange-500 text-white" : "bg-stone-200"}`}
            >
              {i + 1}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className={`h-1 flex-1 rounded ${i < idx ? "bg-orange-500" : "bg-stone-200"}`}
              />
            )}
          </li>
        ))}
      </ol>

      {f.step === "upload" && (
        <Card>
          <h1 className="text-2xl font-bold">{t.upload}</h1>
          <p className="mt-1 text-sm text-stone-500">{t.uploadHint}</p>
          <label className="mt-6 grid aspect-square w-56 cursor-pointer place-items-center overflow-hidden rounded-3xl border-4 border-dashed border-orange-300 bg-white mx-auto">
            {f.photo ? (
              <img src={f.photo} alt="" className="size-full object-cover" />
            ) : (
              <span className="text-orange-500">+ {t.choose}</span>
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
            className="mt-3 text-sm underline"
          >
            {t.useSample}
          </button>
          <label className="mt-6 flex items-start gap-2 text-start text-sm">
            <input
              type="checkbox"
              checked={f.consent}
              onChange={(e) => f.setConsent(e.target.checked)}
              className="mt-1"
            />
            {t.consent}
          </label>
          <Primary disabled={!f.photo || !f.consent} onClick={() => f.go("avatar")}>
            {t.next}
          </Primary>
        </Card>
      )}

      {f.step === "avatar" && (
        <Card>
          <h1 className="text-2xl font-bold">{t.avatar}</h1>
          <div className="mt-6 flex items-center justify-center gap-6">
            <img
              src={f.photo ?? SAMPLE_PHOTO}
              alt=""
              className={`size-28 rounded-2xl object-cover transition ${f.avatarReady ? "opacity-20 grayscale" : ""}`}
            />
            <span className="text-3xl rtl:rotate-180">→</span>
            <div className="grid size-40 place-items-center rounded-full bg-pink-100">
              {f.avatarReady ? (
                <img src={AVATAR} alt="" className="size-36" />
              ) : (
                <span className="animate-pulse text-4xl">✨</span>
              )}
            </div>
          </div>
          {f.avatarReady && (
            <p className="mt-4 text-sm">
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700">
                ✓ {t.photoDeleted}
              </span>{" "}
              {t.avatarHint}
            </p>
          )}
          <Primary disabled={!f.avatarReady} onClick={() => f.go("wait")}>
            {t.generate} · {t.credits}
          </Primary>
        </Card>
      )}

      {f.step === "wait" && (
        <Card>
          <h1 className="text-2xl font-bold">{f.done ? t.ready : t.wait}</h1>
          <p className="mt-1 text-sm text-stone-500">{t.waitHint}</p>
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full bg-orange-500 transition-all"
              style={{ width: `${(f.ready / f.total) * 100}%` }}
            />
          </div>
          <p className="mt-2 text-sm">
            {f.ready} / {f.total}
          </p>
          <div className="mt-6 grid grid-cols-4 gap-2">
            {PAGES[lang].map((_, i) => (
              <div key={i} className="aspect-[4/3] overflow-hidden rounded-lg bg-stone-200">
                {i < f.ready && (
                  <img src={pageImage(i, 300, 220)} alt="" className="size-full object-cover" />
                )}
              </div>
            ))}
          </div>
          {f.done ? (
            <Primary onClick={() => f.go("read")}>{t.read}</Primary>
          ) : (
            <button type="button" className="mt-6 text-sm underline">
              {t.leave}
            </button>
          )}
        </Card>
      )}

      {f.step === "read" && <BookSpread f={f} lang={lang} />}
    </div>
  );
}

function BookSpread({ f, lang }: { f: Flow; lang: Lang }) {
  const t = T[lang];
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-4 text-center font-serif text-3xl">{TITLE[lang]}</h1>
      <div className="grid overflow-hidden rounded-xl bg-white shadow-2xl md:grid-cols-2">
        <img src={pageImage(f.page)} alt="" className="aspect-[4/3] size-full object-cover" />
        <div className="flex flex-col justify-between p-10">
          <p className="font-serif text-2xl leading-relaxed">{PAGES[lang][f.page]}</p>
          <div className="mt-8 flex items-center justify-between text-sm text-stone-500">
            <button type="button" onClick={() => f.setPage(f.page - 1)} disabled={f.page === 0}>
              <span className="inline-block rtl:rotate-180">←</span>
            </button>
            <span>
              {t.page} {f.page + 1} {t.of} {f.total}
            </span>
            <button
              type="button"
              onClick={() => f.setPage(f.page + 1)}
              disabled={f.page === f.total - 1}
            >
              <span className="inline-block rtl:rotate-180">→</span>
            </button>
          </div>
        </div>
      </div>
      <button type="button" onClick={f.restart} className="mx-auto mt-6 block text-sm underline">
        {t.restart}
      </button>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-lg">
      {children}
    </div>
  );
}

function Primary(props: { children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      className="mt-6 w-full rounded-full bg-orange-500 py-3 font-bold text-white disabled:opacity-40"
    >
      {props.children}
    </button>
  );
}
