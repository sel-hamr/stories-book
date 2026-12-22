import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminPlansPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";
import {
  migrate,
  previewMigration,
  publishPlan,
  saveCreditPack,
  saveDraft,
  setCreditCost,
} from "./actions";

export const metadata: Metadata = { title: "Plans · Admin" };

export default async function Page() {
  await requireAdmin();
  const admin = getAdmin();
  const [plans, costs, packs] = await Promise.all([
    admin.plans(),
    admin.creditCosts(),
    admin.creditPacks(),
  ]);
  return (
    <AdminPlansPage
      plans={plans}
      costs={costs}
      packs={packs}
      actions={{
        saveDraft,
        publish: publishPlan,
        preview: previewMigration,
        migrate,
        setCreditCost,
        saveCreditPack,
      }}
    />
  );
}
