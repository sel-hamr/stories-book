import type { Clock } from "./clock";

export interface Duration {
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

export interface FakeClock extends Clock {
  set(at: Date): void;
  advance(by: Duration): void;
}

const DEFAULT_START = new Date("2026-01-01T00:00:00Z");

function toMilliseconds(by: Duration): number {
  return (
    (by.days ?? 0) * 86_400_000 +
    (by.hours ?? 0) * 3_600_000 +
    (by.minutes ?? 0) * 60_000 +
    (by.seconds ?? 0) * 1_000 +
    (by.milliseconds ?? 0)
  );
}

export function createFakeClock(start: Date = DEFAULT_START): FakeClock {
  let current = start.getTime();
  return {
    now: () => new Date(current),
    set: (at) => {
      current = at.getTime();
    },
    advance: (by) => {
      current += toMilliseconds(by);
    },
  };
}
