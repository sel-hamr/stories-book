import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publicStoryTarget } from "../index";
import { createLibraryOn } from "./library";
import { type AdminWorld, createAdminWorld } from "./world";

describe("admin: To review and Reports", () => {
  let world: AdminWorld;
  let library: ReturnType<typeof createLibraryOn>;
  let ownerId: string;
  let seriesId: string;

  beforeEach(async () => {
    world = await createAdminWorld();
    library = createLibraryOn(world);
    ownerId = await world.parent("Amina");
    const storyId = await world.story(ownerId);
    seriesId = (await world.stories.get(ownerId, storyId))?.seriesId ?? "";
    const published = await library.publish(ownerId, seriesId, {
      names: [{ shownAs: "pseudonym", pseudonym: "Robin" }],
      consent: true,
    });
    expect(published.kind).toBe("published");
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("hides a Public Story with a reason: audited, the owner emailed in the Story's language", async () => {
    expect((await world.admin.toReview()).map((item) => item.title)).toEqual([
      "Robin and the Moon",
    ]);
    expect((await world.admin.dashboard("7d")).moderation).toEqual({ reviews: 1, reports: 0 });

    expect(await world.admin.hidePublicStory(world.sara, seriesId, "  ")).toEqual({
      kind: "reason-required",
    });
    expect(await world.admin.hidePublicStory(world.sara, seriesId, "Too scary")).toEqual({
      kind: "done",
    });

    expect(await library.read(seriesId)).toBeNull();
    const email = world.email.sentTo("amina@example.com").at(-1);
    expect(email?.subject).toBe("Your Public Story “Robin and the Moon” was hidden");
    expect(email?.html).toContain("Too scary");
    const [entry] = await world.admin.auditLog({ target: publicStoryTarget(seriesId) });
    expect(entry).toMatchObject({
      action: "public-story.hide",
      reason: "Too scary",
      before: { hidden: false },
      after: { hidden: true, reviewed: true },
    });
    expect((await world.admin.dashboard("7d")).moderation).toEqual({ reviews: 0, reports: 0 });
    // Still listed, to be restored.
    expect((await world.admin.hiddenByAdmin()).map((item) => item.seriesId)).toEqual([seriesId]);
    expect(await world.admin.restorePublicStory(world.sara, seriesId, "Reviewed again")).toEqual({
      kind: "done",
    });
    expect(await world.admin.hiddenByAdmin()).toEqual([]);
    expect(await library.read(seriesId)).not.toBeNull();
  });

  it("restores a Story hidden by Reports with a reason, logged, with no email", async () => {
    await library.report(seriesId, "no-consent", "", "visitor");
    expect((await world.admin.reported()).map((item) => item.reports)).toEqual([
      [{ reason: "no-consent", note: "", createdAt: expect.any(Date) }],
    ]);
    expect((await world.admin.dashboard("7d")).moderation.reports).toBe(1);

    expect(await world.admin.restorePublicStory(world.sara, seriesId, " ")).toEqual({
      kind: "reason-required",
    });
    expect(await library.read(seriesId)).toBeNull();
    expect(
      await world.admin.restorePublicStory(world.sara, seriesId, "My own son, consent checked"),
    ).toEqual({ kind: "done" });
    expect(await library.read(seriesId)).not.toBeNull();
    expect(world.email.sentTo("amina@example.com").map((m) => m.subject)).not.toContainEqual(
      expect.stringContaining("hidden"),
    );
    const [entry] = await world.admin.auditLog({ target: publicStoryTarget(seriesId) });
    expect(entry).toMatchObject({
      action: "public-story.restore",
      reason: "My own son, consent checked",
      before: { hidden: true },
      after: { hidden: false },
    });
  });

  it("marks a new Public Story reviewed; banning its owner keeps it out of the library", async () => {
    expect(await world.admin.markReviewed(world.sara, seriesId)).toEqual({ kind: "done" });
    expect(await world.admin.markReviewed(world.sara, seriesId)).toEqual({ kind: "unchanged" });
    expect(await world.admin.toReview()).toEqual([]);

    await world.admin.setBanned(world.sara, ownerId, true, "Abuse");
    expect((await library.browse({})).cards).toEqual([]);
    await world.admin.setBanned(world.sara, ownerId, false, "");
    expect((await library.browse({})).cards).toHaveLength(1);
  });
});
