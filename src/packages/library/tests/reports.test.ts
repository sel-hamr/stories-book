import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REPORTS_PER_HOUR } from "../index";
import { createLibraryWorld, type LibraryWorld, type Parent } from "./world";

describe("library: Reports and moderation", () => {
  let world: LibraryWorld;
  let amina: Parent;
  let seriesId: string;

  beforeEach(async () => {
    world = await createLibraryWorld();
    amina = await world.parent("Amina", ["Adam"]);
    seriesId = await world.seriesOf(amina, await world.story(amina, ["Adam"], "Adam and the Moon"));
    await world.publish(amina, seriesId);
  });

  afterEach(async () => {
    await world.database.close();
  });

  const visible = async () => (await world.library.read(seriesId)) !== null;

  it("3 distinct reporters hide a Story until an Admin restores it", async () => {
    expect(await world.library.report(seriesId, "inappropriate", "", "visitor-a")).toBe("received");
    await world.library.report(seriesId, "other", "", "visitor-a");
    await world.library.report(seriesId, "inappropriate", "", "visitor-b");
    expect(await visible()).toBe(true);
    await world.library.report(seriesId, "other", "Scary", "visitor-c");
    expect(await visible()).toBe(false);
    expect(await world.library.status(amina.id, seriesId)).toMatchObject({
      hidden: { by: "reports", reason: null },
    });
    expect((await world.moderation.reported()).map((item) => item.seriesId)).toEqual([seriesId]);
    expect(await world.moderation.queueSizes()).toEqual({ reviews: 1, reports: 1 });

    expect(await world.moderation.restore(seriesId)).toMatchObject({ kind: "done" });
    expect(await world.moderation.restore(seriesId)).toEqual({ kind: "unchanged" });
    expect(await visible()).toBe(true);
    expect(await world.moderation.queueSizes()).toEqual({ reviews: 0, reports: 0 });
    // Restoring resolved the old Reports: it takes 3 new reporters to hide it again.
    await world.library.report(seriesId, "other", "", "visitor-d");
    expect(await visible()).toBe(true);
  });

  it("one 'my child without consent' Report hides it at once", async () => {
    await world.library.report(seriesId, "no-consent", "This is my son", "visitor-a");
    expect(await visible()).toBe(false);
    expect((await world.library.browse({})).cards).toEqual([]);
  });

  it("rate-limits a reporter per hour, and refuses Reports on what isn't public", async () => {
    const other = await world.seriesOf(amina, await world.story(amina, ["Adam"], "Adam again"));
    await world.publish(amina, other);
    for (let i = 0; i < REPORTS_PER_HOUR; i += 1) {
      expect(await world.library.report(other, "other", "", "spammer")).toBe("received");
    }
    expect(await world.library.report(seriesId, "other", "", "spammer")).toBe("rate-limited");
    world.clock.advance({ minutes: 61 });
    expect(await world.library.report(seriesId, "other", "", "spammer")).toBe("received");
    expect(await world.library.report("nope", "other", "", "visitor-a")).toBe("not-found");
    expect(await world.library.report(seriesId, "rude" as never, "", "visitor-a")).toBe("invalid");
  });

  it("an Admin hides with a reason, and marking reviewed empties the To review queue", async () => {
    expect((await world.moderation.toReview()).map((item) => item.seriesId)).toEqual([seriesId]);
    expect(await world.moderation.markReviewed(seriesId)).toMatchObject({ kind: "done" });
    expect(await world.moderation.toReview()).toEqual([]);

    const hidden = await world.moderation.hide(seriesId, "Frightening scenes");
    expect(hidden).toMatchObject({
      kind: "done",
      ownerId: amina.id,
      before: { hidden: false },
      after: { hidden: true },
    });
    expect(await visible()).toBe(false);
    expect(await world.library.status(amina.id, seriesId)).toMatchObject({
      hidden: { by: "admin", reason: "Frightening scenes" },
    });
    // Publishing again doesn't lift a hide; it only goes back to the review queue.
    await world.publish(amina, seriesId);
    expect(await visible()).toBe(false);
    expect(await world.moderation.queueSizes()).toEqual({ reviews: 1, reports: 0 });
  });
});
