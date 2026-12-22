import { currentAccount } from "../../../../../../packages/identity/server";
import { getLibrary } from "../../../../../../packages/library/server";

// A Public Story's illustration. Never in image search (ADR 0005), and cached only briefly so a
// hidden Story's pictures stop being served quickly. The owner and Admins still see a hidden one.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; storyId: string; number: string }> },
) {
  const { id, storyId, number } = await params;
  const page = Number(number);
  if (!Number.isInteger(page) || page < 1) return new Response(null, { status: 404 });
  const library = getLibrary();
  let image = await library.pageImage(id, storyId, page);
  let shared = true;
  if (!image) {
    const account = await currentAccount();
    if (account) {
      image = await library.pageImage(id, storyId, page, {
        accountId: account.id,
        admin: account.admin,
      });
      shared = false;
    }
  }
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Blob([new Uint8Array(image.bytes)]), {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": shared ? "public, max-age=300" : "private, no-store",
      "X-Robots-Tag": "noindex, noimageindex",
    },
  });
}
