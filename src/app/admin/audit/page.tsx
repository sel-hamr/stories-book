import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminAuditPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";

export const metadata: Metadata = { title: "Audit log · Admin" };

export default async function Page() {
  await requireAdmin();
  return <AdminAuditPage entries={await getAdmin().auditLog({ limit: 500 })} />;
}
