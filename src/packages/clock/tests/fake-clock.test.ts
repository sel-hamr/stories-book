import { describe, expect, it } from "vitest";
import { systemClock } from "../index";
import { createFakeClock } from "../testing";

describe("clock", () => {
  it("the system clock reports the current time", () => {
    const before = Date.now();
    const now = systemClock.now().getTime();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });

  it("the fake clock stays fixed until advanced", () => {
    const clock = createFakeClock(new Date("2026-03-01T00:00:00Z"));
    expect(clock.now()).toEqual(new Date("2026-03-01T00:00:00Z"));
    clock.advance({ days: 7, hours: 1 });
    expect(clock.now()).toEqual(new Date("2026-03-08T01:00:00Z"));
    clock.set(new Date("2027-01-01T00:00:00Z"));
    expect(clock.now()).toEqual(new Date("2027-01-01T00:00:00Z"));
  });

  it("hands out copies so callers cannot move time", () => {
    const clock = createFakeClock(new Date("2026-03-01T00:00:00Z"));
    clock.now().setFullYear(2000);
    expect(clock.now()).toEqual(new Date("2026-03-01T00:00:00Z"));
  });
});
