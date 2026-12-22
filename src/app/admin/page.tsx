import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DASHBOARD_PERIODS, type DashboardPeriod } from "../../packages/admin/index";
import { getAdmin } from "../../packages/admin/server";
import { AdminDashboardPage, AdminGatePage } from "../../packages/admin-pages/index";
import { currentAdminAccess } from "../../packages/identity/server";

export const metadata: Metadata = { title: "Admin · Stories Book" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const access = await currentAdminAccess();
  if (access.kind === "signed-out") redirect("/sign-in");
  if (access.kind === "not-admin") notFound();
  if (access.kind === "setup-2fa")
    return <AdminGatePage step="setup-2fa" hasPassword={access.hasPassword} />;
  if (access.kind === "verify-2fa") return <AdminGatePage step="verify-2fa" hasPassword />;
  const { period } = await searchParams;
  const chosen =
    DASHBOARD_PERIODS.find((one) => one === period) ?? ("30d" satisfies DashboardPeriod);
  return <AdminDashboardPage numbers={await getAdmin().dashboard(chosen)} />;
}
