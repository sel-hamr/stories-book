import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminGenerationsPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";
import { refundGeneration } from "./actions";

export const metadata: Metadata = { title: "Generations · Admin" };

export default async function Page() {
  await requireAdmin();
  return (
    <AdminGenerationsPage failed={await getAdmin().failedGenerations()} refund={refundGeneration} />
  );
}
