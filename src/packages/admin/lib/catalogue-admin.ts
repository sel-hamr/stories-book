import type { Catalogue, CatalogueInput, CatalogueKind } from "../../catalogue/index";
import type { AdminIdentity } from "../../identity/accounts";
import type { AuditLog } from "./audit";

/** The catalogue as the admin panel edits it, every change logged. */
export function createCatalogueAdmin(catalogue: Catalogue, audit: AuditLog) {
  return {
    catalogue: (kind: CatalogueKind) => catalogue.list(kind, { includeRetired: true }),

    async saveCatalogueItem(actor: AdminIdentity, input: CatalogueInput) {
      const before = await catalogue.find(input.kind, input.id);
      const result = await catalogue.save(input);
      if (result.kind === "saved") {
        await audit.record(actor, {
          action: "catalogue.save",
          target: `${input.kind}:${input.id}`,
          before,
          after: await catalogue.find(input.kind, input.id),
        });
      }
      return result;
    },

    async setCatalogueItemActive(
      actor: AdminIdentity,
      kind: CatalogueKind,
      id: string,
      active: boolean,
    ) {
      if (!(await catalogue.setActive(kind, id, active))) return { kind: "not-found" as const };
      await audit.record(actor, {
        action: active ? "catalogue.restore" : "catalogue.retire",
        target: `${kind}:${id}`,
        before: { active: !active },
        after: { active },
      });
      return { kind: "done" as const };
    },
  };
}
