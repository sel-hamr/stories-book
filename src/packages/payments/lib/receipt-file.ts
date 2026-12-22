const startsWith = (file: Uint8Array, bytes: number[], at = 0) =>
  bytes.every((byte, index) => file[at + index] === byte);

/**
 * The type of a receipt from its first bytes (never from the name or the browser's claim):
 * a PDF or a PNG, JPEG or WebP screenshot. Null for anything else.
 */
export function sniffReceipt(file: Uint8Array): string | null {
  if (startsWith(file, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  if (startsWith(file, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(file, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(file, [0x52, 0x49, 0x46, 0x46]) && startsWith(file, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}
