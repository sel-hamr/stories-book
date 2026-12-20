/**
 * Internal implementation. Not reachable from outside the package:
 * callers go through the entry point at `../index.ts`.
 */
export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function buildGreeting(name: string): string {
  const clean = normalizeName(name);
  return clean.length === 0 ? "Hello, stranger!" : `Hello, ${clean}!`;
}
