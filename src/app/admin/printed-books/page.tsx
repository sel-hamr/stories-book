import type { Metadata } from "next";
import { getAdmin } from "../../../packages/admin/server";
import { AdminPrintedBooksPage } from "../../../packages/admin-pages/index";
import { PRINTED_BOOK_STATUSES, type PrintedBookStatus } from "../../../packages/printing/index";
import { requireAdmin } from "../guard";
import { movePrintedBook } from "./actions";

export const metadata: Metadata = { title: "Printed Books · Admin" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const asked = (await searchParams).status;
  const status = PRINTED_BOOK_STATUSES.includes(asked as PrintedBookStatus)
    ? (asked as PrintedBookStatus)
    : null;
  const admin = getAdmin();
  const [orders, counts] = await Promise.all([
    admin.printedBooks(status ?? undefined),
    admin.printedBookCounts(),
  ]);
  return (
    <AdminPrintedBooksPage
      orders={orders}
      status={status}
      counts={counts}
      actions={{ move: movePrintedBook }}
    />
  );
}
