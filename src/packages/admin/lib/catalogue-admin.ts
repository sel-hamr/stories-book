import type { CatalogueInput, CatalogueKind } from "../../catalogue/index";
import type { AdminIdentity } from "../../identity/accounts";
import type { Services } from "./services";

type InTransaction = <T>(work: (services: Services) => Promise<T>) => Promise<T>;

/** The catalogue as the admin panel edits it, every change logged in the same transaction. */
export function createCatalogueAdmin(inTransaction: InTransaction) {
  return {
    catalogue: (kind: CatalogueKind) =>
      inTransaction(({ catalogue }) => catalogue.list(kind, { includeRetired: true })),

    saveCatalogueItem: (actor: AdminIdentity, input: CatalogueInput) =>
      inTransaction(async ({ catalogue, audit }) => {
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
      }),

    setCatalogueItemActive: (
      actor: AdminIdentity,
      kind: CatalogueKind,
      id: string,
      active: boolean,
    ) =>
      inTransaction(async ({ catalogue, audit }) => {
        if (!(await catalogue.setActive(kind, id, active))) return { kind: "not-found" as const };
        await audit.record(actor, {
          action: active ? "catalogue.restore" : "catalogue.retire",
          target: `${kind}:${id}`,
          before: { active: !active },
          after: { active },
        });
        return { kind: "done" as const };
      }),
  };
}
