import { and, asc, eq, max } from "drizzle-orm";
import type { Database } from "../../db/index";
import { catalogueItem } from "../../db/schema";
import { LOCALES, type Locale } from "../../i18n/index";

/** Themes are premises, Styles are the illustrations' look, Tones the narrative mood. */
export type CatalogueKind = "theme" | "style" | "tone";
export const CATALOGUE_KINDS: readonly CatalogueKind[] = ["theme", "style", "tone"];

export type CatalogueLabels = Record<Locale, string>;

export interface CatalogueItem {
  kind: CatalogueKind;
  id: string;
  /** What a Parent sees, in each UI language. */
  labels: CatalogueLabels;
  /** What the AI is told: a Theme's premise, a Style's or Tone's English name. */
  prompt: string;
  active: boolean;
}

export interface CatalogueInput {
  kind: CatalogueKind;
  id: string;
  labels: CatalogueLabels;
  prompt: string;
}

export type SaveCatalogueResult =
  { kind: "saved" } | { kind: "invalid"; field: "kind" | "id" | "labels" | "prompt" };

export interface Catalogue {
  /** The items on offer, in order; retired ones too when asked. */
  list(kind: CatalogueKind, options?: { includeRetired?: boolean }): Promise<CatalogueItem[]>;
  /** One item, retired or not: Stories keep the ids they were made with. */
  find(kind: CatalogueKind, id: string): Promise<CatalogueItem | null>;
  /** Whether a Parent may pick this item now. */
  isActive(kind: CatalogueKind, id: string): Promise<boolean>;
  /** Adds an item at the end of its list, or edits it. Its id never changes. */
  save(input: CatalogueInput): Promise<SaveCatalogueResult>;
  /** Retires an item (no longer offered) or brings it back. False when it doesn't exist. */
  setActive(kind: CatalogueKind, id: string, active: boolean): Promise<boolean>;
}

/** What an item may hold: a lowercase dashed id, a label per language, the AI prompt. */
export const CATALOGUE_LIMITS = {
  idPattern: "[a-z0-9]+(-[a-z0-9]+)*",
  maxId: 40,
  maxLabel: 80,
  maxPrompt: 600,
} as const;
const ID = new RegExp(`^${CATALOGUE_LIMITS.idPattern}$`);
const MAX_LABEL = CATALOGUE_LIMITS.maxLabel;
const MAX_PROMPT = CATALOGUE_LIMITS.maxPrompt;

type Row = typeof catalogueItem.$inferSelect;

const itemOf = (row: Row): CatalogueItem => ({
  kind: row.kind,
  id: row.id,
  labels: row.labels as CatalogueLabels,
  prompt: row.prompt,
  active: row.active,
});

function cleanLabels(labels: unknown): CatalogueLabels | null {
  if (typeof labels !== "object" || labels === null) return null;
  const clean = {} as CatalogueLabels;
  for (const locale of LOCALES) {
    const label = (labels as Record<string, unknown>)[locale];
    if (typeof label !== "string") return null;
    const trimmed = label.trim();
    if (!trimmed || trimmed.length > MAX_LABEL) return null;
    clean[locale] = trimmed;
  }
  return clean;
}

export function createCatalogue({ db }: { db: Database }): Catalogue {
  const one = async (kind: CatalogueKind, id: string) => {
    const [row] = await db
      .select()
      .from(catalogueItem)
      .where(and(eq(catalogueItem.kind, kind), eq(catalogueItem.id, id)));
    return row ?? null;
  };

  return {
    async list(kind, options = {}) {
      const rows = await db
        .select()
        .from(catalogueItem)
        .where(
          options.includeRetired
            ? eq(catalogueItem.kind, kind)
            : and(eq(catalogueItem.kind, kind), eq(catalogueItem.active, true)),
        )
        .orderBy(asc(catalogueItem.position), asc(catalogueItem.id));
      return rows.map(itemOf);
    },

    async find(kind, id) {
      const row = await one(kind, id);
      return row ? itemOf(row) : null;
    },

    async isActive(kind, id) {
      return (await one(kind, id))?.active === true;
    },

    async save(input) {
      if (!CATALOGUE_KINDS.includes(input.kind)) return { kind: "invalid", field: "kind" };
      if (
        typeof input.id !== "string" ||
        !ID.test(input.id) ||
        input.id.length > CATALOGUE_LIMITS.maxId
      ) {
        return { kind: "invalid", field: "id" };
      }
      const labels = cleanLabels(input.labels);
      if (!labels) return { kind: "invalid", field: "labels" };
      const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
      if (!prompt || prompt.length > MAX_PROMPT) return { kind: "invalid", field: "prompt" };
      await db.transaction(async (tx) => {
        const [last] = await tx
          .select({ position: max(catalogueItem.position) })
          .from(catalogueItem)
          .where(eq(catalogueItem.kind, input.kind));
        await tx
          .insert(catalogueItem)
          .values({
            kind: input.kind,
            id: input.id,
            labels,
            prompt,
            position: (last?.position ?? 0) + 1,
          })
          .onConflictDoUpdate({
            target: [catalogueItem.kind, catalogueItem.id],
            set: { labels, prompt },
          });
      });
      return { kind: "saved" };
    },

    async setActive(kind, id, active) {
      const updated = await db
        .update(catalogueItem)
        .set({ active })
        .where(and(eq(catalogueItem.kind, kind), eq(catalogueItem.id, id)))
        .returning({ id: catalogueItem.id });
      return updated.length > 0;
    },
  };
}
