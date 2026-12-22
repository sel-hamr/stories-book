"use client";

import { CATALOGUE_LIMITS, type CatalogueItem, type CatalogueKind } from "../../catalogue/index";
import { ActionForm, type AdminAction } from "./action-form";
import { AdminFrame } from "./admin-frame";
import { CARD, H2, INPUT, LABEL } from "./styles";

const KINDS: { kind: CatalogueKind; title: string; prompt: string }[] = [
  { kind: "theme", title: "Themes", prompt: "Premise told to the AI (English)" },
  {
    kind: "style",
    title: "Illustration Styles",
    prompt: "Style told to the image model (English)",
  },
  { kind: "tone", title: "Tones", prompt: "Tone told to the text model (English)" },
];

export interface CatalogueActions {
  save: AdminAction;
  setActive: AdminAction;
}

function ItemForm({
  kind,
  item,
  prompt,
  action,
}: {
  kind: CatalogueKind;
  item?: CatalogueItem;
  prompt: string;
  action: AdminAction;
}) {
  return (
    <ActionForm action={action} submit={item ? "Save" : "Add"}>
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="block space-y-1">
          <span className={LABEL}>Id</span>
          <input
            name="id"
            required
            defaultValue={item?.id}
            readOnly={item !== undefined}
            pattern={CATALOGUE_LIMITS.idPattern}
            className={INPUT}
          />
        </label>
        <label className="block space-y-1">
          <span className={LABEL}>Français</span>
          <input name="label-fr" required defaultValue={item?.labels.fr} className={INPUT} />
        </label>
        <label className="block space-y-1">
          <span className={LABEL}>English</span>
          <input name="label-en" required defaultValue={item?.labels.en} className={INPUT} />
        </label>
        <label className="block space-y-1">
          <span className={LABEL}>العربية</span>
          <input
            name="label-ar"
            required
            dir="rtl"
            defaultValue={item?.labels.ar}
            className={INPUT}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className={LABEL}>{prompt}</span>
        <textarea
          name="prompt"
          required
          rows={kind === "theme" ? 2 : 1}
          defaultValue={item?.prompt}
          className={`${INPUT} h-auto py-2`}
        />
      </label>
    </ActionForm>
  );
}

export function AdminCataloguesPage({
  items,
  actions,
}: {
  items: Record<CatalogueKind, CatalogueItem[]>;
  actions: CatalogueActions;
}) {
  return (
    <AdminFrame
      area="/admin/catalogues"
      title="Catalogues"
      lead="What Parents pick from when creating a Story, in FR, EN and AR."
    >
      {KINDS.map(({ kind, title, prompt }) => (
        <section key={kind} className={`${CARD} space-y-6`} aria-labelledby={`catalogue-${kind}`}>
          <h2 id={`catalogue-${kind}`} className={H2}>
            {title}
          </h2>
          {items[kind].map((item) => (
            <div key={item.id} className="space-y-3 border-t border-foreground/10 pt-5">
              <p className="text-[14px] font-medium">
                {item.labels.en} {!item.active && <span className="text-coral">· retired</span>}
              </p>
              <ItemForm kind={kind} item={item} prompt={prompt} action={actions.save} />
              <ActionForm action={actions.setActive} submit={item.active ? "Retire" : "Bring back"}>
                <input type="hidden" name="kind" value={kind} />
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="active" value={item.active ? "false" : "true"} />
              </ActionForm>
            </div>
          ))}
          <div className="border-t border-foreground/10 pt-5">
            <p className="mb-3 text-[14px] font-medium">Add one</p>
            <ItemForm kind={kind} prompt={prompt} action={actions.save} />
          </div>
        </section>
      ))}
    </AdminFrame>
  );
}
