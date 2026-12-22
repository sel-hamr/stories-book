import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminPaymentsPage } from "../../../packages/admin-pages/index";
import { requireAdmin } from "../guard";
import { rejectTransfer, validateTransfer } from "./actions";

export const metadata: Metadata = { title: "Pending payments · Admin" };

export default async function Page() {
  await requireAdmin();
  return (
    <AdminPaymentsPage
      pending={await getAdmin().pendingPayments()}
      actions={{ validate: validateTransfer, reject: rejectTransfer }}
    />
  );
}
