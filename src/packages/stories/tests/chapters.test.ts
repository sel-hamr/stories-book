import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ChapterInput } from "../index";
import { createWorld, imagesOf, PHOTO, textOf, type World } from "./setup";

describe("stories: the library, deletion and Chapters", () => {
  let world: World;

  beforeEach(async () => {
    world = await createWorld();
    await world.billing.grantPackCredits(world.accountId, 20, "gift");
  });

  afterEach(async () => {
    await world.database.close();
  });

  const next = (overrides: Partial<ChapterInput> = {}): ChapterInput => ({
    prompt: "Adam and the turtle sail to the coral city.",
    length: "short",
    ...overrides,
  });

  async function continued(storyId: string, input = next()): Promise<string> {
    const created = await world.stories.continue(world.accountId, storyId, input);
    if (created.kind !== "created") throw new Error(`not created: ${JSON.stringify(created)}`);
    await world.stories.generate(created.storyId);
    return created.storyId;
  }

  it("groups the library by Series, Chapters in order, newest Series first", async () => {
    const first = await world.ready();
    world.clock.advance({ minutes: 1 });
    const lone = await world.ready();
    world.clock.advance({ minutes: 1 });
    // Continuing an older Series brings it back to the top.
    const second = await continued(first);

    const library = await world.stories.library(world.accountId);
    expect(library.map((series) => series.chapters.map((chapter) => chapter.id))).toEqual([
      [first, second],
      [lone],
    ]);
    expect(library[0]?.chapters.map((chapter) => chapter.chapter)).toEqual([1, 2]);
  });

  it("a Chapter inherits the cast, Avatars, Style, Tone and Language, with no new photo", async () => {
    const first = await world.ready(
      world.input({
        illustrationStyle: "cartoon",
        tone: "bedtime",
        language: "fr",
        secondaryCharacters: ["Pistache, a grey cat"],
      }),
    );
    const firstAvatar = imagesOf(world.ai.calls)[1]?.references[0];
    const before = world.ai.calls.length;

    const second = await continued(first);

    const calls = world.ai.calls.slice(before);
    // No Avatar is derived again: a text call, then one image per page drawn with the same Avatar.
    expect(calls.map((call) => call.step)).toEqual(["text", ...Array(8).fill("image")]);
    expect(imagesOf(calls).every((image) => image.references[0] === firstAvatar)).toBe(true);
    expect(imagesOf(calls).every((image) => image.prompt.includes("cartoon"))).toBe(true);
    const prompt = textOf(calls);
    expect(prompt).toContain("French");
    expect(prompt).toContain("bedtime");
    expect(prompt).toContain("Pistache, a grey cat");
    expect(prompt).toContain("coral city");
    // The text model knows what happened before.
    expect(prompt).toContain("Adam and the Sea Turtle");
    expect(await world.stories.get(world.accountId, second)).toMatchObject({
      chapter: 2,
      starring: ["Adam"],
      illustrationStyle: "cartoon",
      tone: "bedtime",
      language: "fr",
      secondaryCharacters: ["Pistache, a grey cat"],
    });
  });

  it("adding a child asks for that child's photo only, with its consent", async () => {
    await world.billing.setOverride(world.accountId, { childProfileCap: 2 }, "test");
    const lina = await world.addChild("Lina", "2021-03-02");
    const first = await world.ready();

    const withoutPhoto = await world.stories.continue(
      world.accountId,
      first,
      next({ addChildIds: [lina], transferConsent: true }),
    );
    expect(withoutPhoto).toEqual({ kind: "invalid", field: "photos" });
    const withoutConsent = await world.stories.continue(
      world.accountId,
      first,
      next({ addChildIds: [lina], photos: { [lina]: PHOTO } }),
    );
    expect(withoutConsent).toEqual({ kind: "invalid", field: "consent" });

    const before = world.ai.calls.length;
    const second = await continued(
      first,
      next({
        addChildIds: [lina],
        photos: { [lina]: PHOTO },
        transferConsent: true,
        secondaryCharacters: ["Grandpa Ali"],
      }),
    );

    const calls = imagesOf(world.ai.calls.slice(before));
    // One new Avatar (Lina's), then pages drawn with both Avatars.
    expect(calls[0]?.references).toHaveLength(1);
    expect(calls.slice(1).every((image) => image.references.length === 2)).toBe(true);
    expect(await world.stories.get(world.accountId, second)).toMatchObject({
      starring: ["Adam", "Lina"],
      starringProfileIds: [world.adamId, lina],
    });
    expect(textOf(world.ai.calls.slice(before))).toContain("Grandpa Ali");
  });

  it("refuses to change the Illustration Style or the Language, or re-add a starring child", async () => {
    const first = await world.ready();
    const attempt = (input: Record<string, unknown>) =>
      world.stories.continue(world.accountId, first, { ...next(), ...input } as ChapterInput);

    expect(await attempt({ illustrationStyle: "cartoon" })).toEqual({
      kind: "invalid",
      field: "options",
    });
    expect(await attempt({ language: "ar" })).toEqual({ kind: "invalid", field: "options" });
    expect(await attempt({ addChildIds: [world.adamId] })).toEqual({
      kind: "invalid",
      field: "children",
    });
  });

  it("a child gone read-only after a downgrade can't star in the next Chapter", async () => {
    await world.billing.setOverride(world.accountId, { childProfileCap: 2 }, "test");
    const lina = await world.addChild("Lina", "2021-03-02");
    const first = await world.ready(
      world.input({
        childIds: [world.adamId, lina],
        photos: { [world.adamId]: PHOTO, [lina]: PHOTO },
      }),
    );
    await world.billing.setOverride(world.accountId, { childProfileCap: 1 }, "test");

    expect(await world.stories.continue(world.accountId, first, next())).toEqual({
      kind: "invalid",
      field: "children",
    });
  });

  it("continues only the latest Chapter, once it is ready", async () => {
    const created = await world.stories.create(world.accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");
    expect(await world.stories.continue(world.accountId, created.storyId, next())).toEqual({
      kind: "not-continuable",
    });
    await world.stories.generate(created.storyId);
    const second = await continued(created.storyId);
    expect(await world.stories.continue(world.accountId, created.storyId, next())).toEqual({
      kind: "not-continuable",
    });
    expect(await world.stories.continue("someone-else", second, next())).toEqual({
      kind: "not-found",
    });
  });

  it("two tabs continuing the same Chapter queue one next Chapter and charge once", async () => {
    const first = await world.ready();
    const balance = await world.billing.balance(world.accountId);

    const results = await Promise.all([
      world.stories.continue(world.accountId, first, next()),
      world.stories.continue(world.accountId, first, next()),
    ]);

    expect(results.map((result) => result.kind).sort()).toEqual(["created", "not-continuable"]);
    expect(await world.billing.balance(world.accountId)).toMatchObject({
      total: balance.total - 1,
    });
    const [series] = await world.stories.library(world.accountId);
    expect(series?.chapters.map((chapter) => chapter.chapter)).toEqual([1, 2]);
  });

  it("a Chapter costs Credits by its length", async () => {
    const first = await world.ready();
    const balance = await world.billing.balance(world.accountId);
    const created = await world.stories.continue(world.accountId, first, next({ length: "long" }));
    expect(created).toMatchObject({ kind: "created", balance: { total: balance.total - 2 } });
  });

  it("deleting a Story never refunds its Credits and removes its files", async () => {
    const storyId = await world.ready();
    const balance = await world.billing.balance(world.accountId);

    expect(await world.stories.remove(world.accountId, storyId)).toEqual({ kind: "removed" });

    expect(await world.billing.balance(world.accountId)).toEqual(balance);
    expect(await world.stories.get(world.accountId, storyId)).toBeNull();
    expect(await world.stories.library(world.accountId)).toEqual([]);
    expect(world.storage.keys()).toEqual([]);
  });

  it("deleting a Chapter keeps the others and the Avatars; the last one takes the Avatars", async () => {
    const first = await world.ready();
    const second = await continued(first);
    const third = await continued(second);
    const avatars = () => world.storage.keys().filter((key) => key.includes("/avatars/"));
    expect(avatars()).toHaveLength(1);

    await world.stories.remove(world.accountId, second);
    let [series] = await world.stories.library(world.accountId);
    expect(series?.chapters.map((chapter) => chapter.id)).toEqual([first, third]);
    expect(avatars()).toHaveLength(1);

    await world.stories.remove(world.accountId, first);
    // The rest still reads, Avatar included, and continues.
    expect(avatars()).toHaveLength(1);
    const fourth = await continued(third);
    [series] = await world.stories.library(world.accountId);
    expect(series?.chapters.map((chapter) => chapter.id)).toEqual([third, fourth]);

    await world.stories.remove(world.accountId, third);
    await world.stories.remove(world.accountId, fourth);
    expect(avatars()).toEqual([]);
    expect(world.storage.keys()).toEqual([]);
    expect(await world.stories.library(world.accountId)).toEqual([]);
  });

  it("a Story being made can't be deleted, and only its own Parent deletes it", async () => {
    const created = await world.stories.create(world.accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");
    expect(await world.stories.remove(world.accountId, created.storyId)).toEqual({
      kind: "in-progress",
    });
    await world.stories.generate(created.storyId);
    expect(await world.stories.remove("someone-else", created.storyId)).toEqual({
      kind: "not-found",
    });
  });
});
