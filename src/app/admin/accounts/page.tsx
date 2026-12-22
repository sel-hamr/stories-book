import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminAccountsPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";
import { deleteAccount, giftCredits, setAdmin, setBanned, setOverride } from "./actions";

export const metadata: Metadata = { title: "Accounts · Admin" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; id?: string }>;
}) {
  const admin = await requireAdmin();
  const { q = "", id } = await searchParams;
  const service = getAdmin();
  const [results, selected] = await Promise.all([
    q.trim() ? service.lookup(q) : [],
    id ? service.account(id) : null,
  ]);
  return (
    <AdminAccountsPage
      query={q}
      results={results}
      selected={selected}
      self={admin.id}
      actions={{
        gift: giftCredits,
        override: setOverride,
        ban: setBanned,
        setAdmin,
        remove: deleteAccount,
      }}
    />
  );
}
