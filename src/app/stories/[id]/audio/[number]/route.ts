import { currentAccount } from "../../../../../packages/identity/server";
import { getRendering } from "../../../../../packages/rendering/server";

/** The byte range a `Range: bytes=start-end` header asks for, or null for the whole file. */
function rangeOf(header: string | null, size: number): { start: number; end: number } | null {
  const match = header ? /^bytes=(\d*)-(\d*)$/.exec(header) : null;
  if (!match || (match[1] === "" && match[2] === "")) return null;
  const start = match[1] === "" ? Math.max(0, size - Number(match[2])) : Number(match[1]);
  const end = match[1] === "" || match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  return start <= end ? { start, end } : null;
}

// A page's narration, only for the Story's own Parent. Private, and revalidated each time: a
// failed narration tried again records new audio at the same address. Answers byte ranges, which
// Safari needs to play audio; a range past the end gets 416.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; number: string }> },
) {
  const account = await currentAccount();
  if (!account) return new Response(null, { status: 401 });
  const { id, number } = await params;
  const page = Number(number);
  if (!Number.isInteger(page) || page < 1) return new Response(null, { status: 404 });
  const audio = await getRendering().pageAudio(account.id, id, page);
  if (!audio) return new Response(null, { status: 404 });
  const size = audio.bytes.length;
  const headers = {
    "Content-Type": audio.type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-cache",
  };
  const asked = request.headers.get("range");
  const range = rangeOf(asked, size);
  if (asked && !range && /^bytes=\d+-\d*$/.test(asked)) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  if (!range) {
    return new Response(new Blob([new Uint8Array(audio.bytes)]), {
      headers: { ...headers, "Content-Length": String(size) },
    });
  }
  const part = audio.bytes.slice(range.start, range.end + 1);
  return new Response(new Blob([part]), {
    status: 206,
    headers: {
      ...headers,
      "Content-Length": String(part.length),
      "Content-Range": `bytes ${range.start}-${range.end}/${size}`,
    },
  });
}
