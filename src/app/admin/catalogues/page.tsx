import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminCataloguesPage } from "../../../packages/admin-pages/index";
import { CATALOGUE_KINDS } from "../../../packages/catalogue/index";
import { requireAdmin } from "../guard";
import { saveCatalogueItem, setCatalogueItemActive } from "./actions";

export const metadata: Metadata = { title: "Catalogues · Admin" };

export default async function Page() {
  await requireAdmin();
  const admin = getAdmin();
  const [theme, style, tone] = await Promise.all(
    CATALOGUE_KINDS.map((kind) => admin.catalogue(kind)),
  );
  return (
    <AdminCataloguesPage
      items={{ theme: theme ?? [], style: style ?? [], tone: tone ?? [] }}
      actions={{ save: saveCatalogueItem, setActive: setCatalogueItemActive }}
    />
  );
}
