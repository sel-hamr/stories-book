import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AiCall } from "../../ai/testing";
import { createWorld, type World } from "./setup";

const textOf = (calls: readonly AiCall[]) => {
  const call = calls.find((c) => c.step === "text");
  if (call?.step !== "text") throw new Error("no text call");
  return call.request.prompt;
};
const imagesOf = (calls: readonly AiCall[]) =>
  calls.flatMap((call) => (call.step === "image" ? [call.request] : []));

describe("stories: every creation option reaches generation", () => {
  let world: World;

  beforeEach(async () => {
    world = await createWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("starts a Story from a Theme: its premise is the story material", async () => {
    const storyId = await world.ready(world.input({ start: { mode: "theme", theme: "space" } }));

    expect(textOf(world.ai.calls)).toMatch(/space|planet|star/i);
    expect(await world.stories.get(world.accountId, storyId)).toMatchObject({
      status: "ready",
      start: { mode: "theme", theme: "space" },
    });
  });

  it("refuses an unknown Theme", async () => {
    const created = await world.stories.create(
      world.accountId,
      world.input({ start: JSON.parse('{"mode":"theme","theme":"horror-house"}') }),
    );
    expect(created).toEqual({ kind: "invalid", field: "prompt" });
  });

  it("starts a Story from the Parent's own text: the AI paginates it, keeping their words", async () => {
    const own = "Adam found a shell that sang. He carried it back to the sea.";
    const storyId = await world.ready(world.input({ start: { mode: "own-text", text: own } }));

    const prompt = textOf(world.ai.calls);
    expect(prompt).toContain(own);
    expect(prompt).toMatch(/parent's own text/i);
    expect(await world.stories.get(world.accountId, storyId)).toMatchObject({
      start: { mode: "own-text", text: own },
    });
  });

  it("writes up to 3 Secondary Characters into the text and the illustrations, never a 4th", async () => {
    const cast = ["Grandma Fatima, who bakes", "Pistache, a grey cat"];
    await world.ready(world.input({ secondaryCharacters: cast }));

    expect(textOf(world.ai.calls)).toContain("Pistache, a grey cat");
    const pages = imagesOf(world.ai.calls).slice(1);
    expect(pages.every((page) => page.prompt.includes("Grandma Fatima"))).toBe(true);
    // Secondary Characters have no Avatar: still one reference, Adam's.
    expect(pages.every((page) => page.references.length === 1)).toBe(true);

    const four = ["a", "b", "c", "d"];
    expect(
      await world.stories.create(world.accountId, world.input({ secondaryCharacters: four })),
    ).toEqual({ kind: "invalid", field: "secondary-characters" });
  });

  it("generates the asked length and defaults the reading level from the youngest child", async () => {
    await world.billing.setOverride(world.accountId, { childProfileCap: 2 }, "test");
    const lina = await world.addChild("Lina", "2023-01-05");
    await world.billing.grantPackCredits(world.accountId, 10, "gift");
    world.setAiText(JSON.stringify({ title: "T", pages: pages(16) }));
    const storyId = await world.ready(
      world.input({
        length: "long",
        childIds: [world.adamId, lina],
        photos: { [world.adamId]: photo(), [lina]: photo() },
      }),
    );

    const story = await world.stories.get(world.accountId, storyId);
    expect(story).toMatchObject({ readingLevel: "3-5", pageCount: 16, starring: ["Adam", "Lina"] });
    expect(textOf(world.ai.calls)).toContain("Pages: exactly 16");
  });

  it("passes Style, Tone and Language through", async () => {
    await world.ready(world.input({ illustrationStyle: "cartoon", tone: "funny", language: "fr" }));

    const prompt = textOf(world.ai.calls);
    expect(prompt).toContain("French");
    expect(prompt).toContain("funny");
    expect(imagesOf(world.ai.calls).every((image) => image.prompt.includes("cartoon"))).toBe(true);
  });

  it("draws HD illustrations only when the Plan allows it", async () => {
    await world.ready();
    expect(imagesOf(world.ai.calls).map((image) => image.quality)).toEqual(
      Array(9).fill("standard"),
    );

    await world.billing.setOverride(world.accountId, { hd: true }, "test");
    const before = world.ai.calls.length;
    await world.ready();
    const hd = imagesOf(world.ai.calls.slice(before)).map((image) => image.quality);
    expect(hd).toEqual(Array(9).fill("hd"));
  });
});

function pages(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    text: `P${i + 1}`,
    illustration: `S${i + 1}`,
  }));
}

function photo() {
  return Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
}
