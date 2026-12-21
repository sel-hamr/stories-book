import { currentAccount } from "../../../../../packages/identity/server";
import { getStories } from "../../../../../packages/stories/server";

// A page's illustration, only for the Story's own Parent. Private: never cached by shared caches.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; number: string }> },
) {
  const account = await currentAccount();
  if (!account) return new Response(null, { status: 401 });
  const { id, number } = await params;
  const page = Number(number);
  if (!Number.isInteger(page) || page < 1) return new Response(null, { status: 404 });
  const image = await getStories().pageImage(account.id, id, page);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Blob([new Uint8Array(image.bytes)]), {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
