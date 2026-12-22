import { timingSafeEqual } from "node:crypto";

/** Whether a sweep request carries `Authorization: Bearer $CRON_SECRET` (compared in constant time). */
export function isCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
