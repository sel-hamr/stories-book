/** `months` calendar months after `from`, in UTC, on the same day or the month's last day. */
export function addMonths(from: Date, months: number): Date {
  const year = from.getUTCFullYear();
  const month = from.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const result = new Date(from);
  result.setUTCFullYear(year, month, Math.min(from.getUTCDate(), lastDay));
  return result;
}

/** Whole billing months from `anchor` to `now`: 0 before the first monthly billing date. */
export function monthsElapsed(anchor: Date, now: Date): number {
  let months = Math.max(
    0,
    (now.getUTCFullYear() - anchor.getUTCFullYear()) * 12 +
      now.getUTCMonth() -
      anchor.getUTCMonth(),
  );
  while (months > 0 && addMonths(anchor, months) > now) months -= 1;
  return months;
}
