import { notFound } from "next/navigation";
import { getAdmin } from "../../../../../packages/admin/server";
import { requireAdmin } from "../../../guard";

// A bank transfer's receipt, for Admins (with 2FA) only. Served as a download-safe attachment
// with its sniffed type, never cached.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  await requireAdmin();
  const { reference } = await params;
  const receipt = await getAdmin().transferReceipt(reference);
  if (!receipt) notFound();
  const extension = receipt.contentType.split("/")[1] ?? "bin";
  return new Response(Buffer.from(receipt.data), {
    headers: {
      "content-type": receipt.contentType,
      "content-disposition": `inline; filename="${reference}.${extension}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
