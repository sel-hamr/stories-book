import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakeClock } from "../../clock/testing";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createNotes } from "../index";

describe("example notes (sample module on real Postgres)", () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createTestDatabase();
  });

  afterEach(async () => {
    await database.close();
  });

  it("lists nothing on a fresh database", async () => {
    const notes = createNotes({ db: database.db, clock: createFakeClock() });
    expect(await notes.list()).toEqual([]);
  });

  it("lists added notes oldest first, stamped by the clock", async () => {
    const clock = createFakeClock(new Date("2026-01-01T09:00:00Z"));
    const notes = createNotes({ db: database.db, clock });

    await notes.add("  Once upon   a time ");
    clock.advance({ minutes: 5 });
    await notes.add("The end");

    expect(await notes.list()).toEqual([
      { body: "Once upon a time", createdAt: new Date("2026-01-01T09:00:00Z") },
      { body: "The end", createdAt: new Date("2026-01-01T09:05:00Z") },
    ]);
  });

  it("refuses an empty note", async () => {
    const notes = createNotes({ db: database.db, clock: createFakeClock() });
    await expect(notes.add("   ")).rejects.toThrow("A note needs some text");
  });
});
