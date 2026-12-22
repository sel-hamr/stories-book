// Image bytes: the type is read from the file itself, never trusted from the upload.

const SIGNATURES: { type: string; matches: (bytes: Uint8Array) => boolean }[] = [
  { type: "image/png", matches: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e },
  { type: "image/jpeg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    type: "image/webp",
    matches: (b) =>
      String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
];

/** The image type of these bytes (PNG, JPEG or WebP), or null when they are not one. */
export function imageTypeOf(bytes: Uint8Array): string | null {
  return SIGNATURES.find((signature) => signature.matches(bytes))?.type ?? null;
}

export function toDataUrl(bytes: Uint8Array): string {
  const type = imageTypeOf(bytes) ?? "application/octet-stream";
  return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
}

/** The bytes of a base64 data URL, or of an https URL the provider hosts the image at. */
export async function bytesOf(url: string): Promise<Uint8Array> {
  const match = /^data:[^;,]+;base64,(.*)$/s.exec(url);
  if (match?.[1] !== undefined) return new Uint8Array(Buffer.from(match[1], "base64"));
  if (!url.startsWith("https://")) throw new Error("The image model returned no usable image");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Image download failed (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

export const storageKeys = {
  photo: (storyId: string, position: number) => `stories/${storyId}/photos/${position}`,
  avatar: (storyId: string, position: number) => `stories/${storyId}/avatars/${position}`,
  page: (storyId: string, number: number) => `stories/${storyId}/pages/${number}`,
};

export type PdfVariant = "clean" | "watermarked";

/**
 * Files the rendering package derives from a finished Story: a page read aloud and the PDFs. They
 * live under the Story's keys so its deletion (or its Account's) removes them too.
 */
export const derivedKeys = {
  audio: (storyId: string, number: number) => `stories/${storyId}/audio/${number}`,
  pdf: (storyId: string, variant: PdfVariant) => `stories/${storyId}/pdf/${variant}`,
  /** Every derived file a Story of this many pages may have, each page's audio type included. */
  all: (storyId: string, pageCount: number) => [
    ...Array.from({ length: pageCount }, (_, index) => {
      const audio = derivedKeys.audio(storyId, index + 1);
      return [audio, `${audio}.type`];
    }).flat(),
    derivedKeys.pdf(storyId, "clean"),
    derivedKeys.pdf(storyId, "watermarked"),
  ],
};
