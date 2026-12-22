import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminCataloguesPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";
import { saveCatalogueItem, setCatalogueItemActive } from "./actions";

export const metadata: Metadata = { title: "Catalogues · Admin" };

export default async function Page() {
  await requireAdmin();
  const admin = getAdmin();
  const [theme, style, tone] = await Promise.all([
    admin.catalogue("theme"),
    admin.catalogue("style"),
    admin.catalogue("tone"),
  ]);
  return (
    <AdminCataloguesPage
      items={{ theme, style, tone }}
      actions={{ save: saveCatalogueItem, setActive: setCatalogueItemActive }}
    />
  );
}
