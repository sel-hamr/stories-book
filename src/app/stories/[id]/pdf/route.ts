import { currentAccount } from "../../../../packages/identity/server";
import { getRendering } from "../../../../packages/rendering/server";

// The Story as a PDF, only for its own Parent: watermarked on Free, clean when the Plan has it.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const account = await currentAccount();
  if (!account) return new Response(null, { status: 401 });
  const result = await getRendering().pdf(account.id, (await params).id);
  if (result.kind === "not-found") return new Response(null, { status: 404 });
  if (result.kind === "not-ready") return new Response(null, { status: 409 });
  const { fileName, bytes } = result.pdf;
  return new Response(new Blob([new Uint8Array(bytes)]), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="story.pdf"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      // The variant follows the Plan, which can change: never reuse a cached copy.
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
