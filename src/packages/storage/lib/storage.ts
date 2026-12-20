/** Storage adapter: photos, Avatars, pages, audio, PDFs and receipts, addressed by key. */
export interface Storage {
  put(key: string, data: Uint8Array): Promise<void>;
  /** The stored bytes, or null when nothing is stored under the key. */
  get(key: string): Promise<Uint8Array | null>;
  /** Deleting a missing key is not an error. */
  delete(key: string): Promise<void>;
}

/** Keys are slash-separated segments of letters, digits, `.`, `_` and `-`, never `..`. */
export function assertValidKey(key: string): void {
  const segments = key.split("/");
  const valid = segments.every(
    (segment) => /^[A-Za-z0-9._-]+$/.test(segment) && segment !== "." && segment !== "..",
  );
  if (!valid) throw new Error(`Invalid storage key: ${JSON.stringify(key)}`);
}
