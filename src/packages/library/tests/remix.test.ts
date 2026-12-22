import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RemixInput } from "../../stories/index";
import { createLibraryWorld, type LibraryWorld, type Parent, PHOTO } from "./world";

describe("library: Remix", () => {
  let world: LibraryWorld;
  let amina: Parent;
  let omar: Parent;
  let original: string;

  beforeEach(async () => {
    world = await createLibraryWorld();
    amina = await world.parent("Amina", ["Adam", "Lina"]);
    omar = await world.parent("Omar", ["Sami"]);
    const first = await world.story(amina, ["Adam"], "Adam finds the Moon");
    await world.chapter(amina, first, "Adam lands");
    original = await world.seriesOf(amina, first);
    await world.publish(amina, original, [{ shownAs: "pseudonym", pseudonym: "Robin" }]);
  });

  afterEach(async () => {
    await world.database.close();
  });

  const input = (parent: Parent, names: string[], overrides: Partial<RemixInput> = {}) => {
    const childIds = names.map((name) => parent.children[name] as string);
    return {
      childIds,
      photos: Object.fromEntries(childIds.map((id) => [id, PHOTO])),
      transferConsent: true,
      length: "short" as const,
      illustrationStyle: "cartoon",
      language: "fr" as const,
      ...overrides,
    };
  };

  async function remix(parent: Parent, seriesId: string, names: string[]) {
    const created = await world.library.remix(parent.id, seriesId, input(parent, names));
    if (created.kind !== "created") throw new Error(`not created: ${JSON.stringify(created)}`);
    await world.stories.generate(created.storyId);
    return created.storyId;
  }

  it("recasts the first Chapter's public text with the remixer's child, in own-text mode, for Credits", async () => {
    const before = (await world.billing.balance(omar.id)).total;
    const before_calls = world.ai.calls.length;
    const storyId = await remix(omar, original, ["Sami"]);

    const story = await world.stories.get(omar.id, storyId);
    expect(story).toMatchObject({
      chapter: 1,
      illustrationStyle: "cartoon",
      language: "fr",
      starring: ["Sami"],
      start: { mode: "own-text" },
    });
    const text = story?.start.mode === "own-text" ? story.start.text : "";
    expect(text).toContain("Page 1: Sami finds the Moon.");
    expect(text).not.toMatch(/Adam|Robin|lands/);
    expect((await world.billing.balance(omar.id)).total).toBeLessThan(before);
    // A new Avatar from Sami's photo, then the text, then every page illustrated again.
    const calls = world.ai.calls.slice(before_calls);
    expect(calls.filter((call) => call.step === "image")).toHaveLength(9);
  });

  it("credits the first original and the direct parent, and survives unpublishing", async () => {
    const remixed = await world.seriesOf(omar, await remix(omar, original, ["Sami"]));
    await world.publish(omar, remixed);
    const salma = await world.parent("Salma", ["Nour"]);
    const again = await world.seriesOf(salma, await remix(salma, remixed, ["Nour"]));

    expect(await world.library.attribution(again)).toEqual({
      origin: { seriesId: original, title: "Robin finds the Moon" },
      parent: { seriesId: remixed, title: expect.any(String) },
    });
    expect(await world.library.attribution(remixed)).toEqual({
      origin: { seriesId: original, title: "Robin finds the Moon" },
    });

    await world.library.unpublish(amina.id, original);
    expect(await world.library.attribution(again)).toMatchObject({ origin: null });
    await world.stories.remove(omar.id, (await world.stories.list(omar.id))[0]?.id ?? "");
    expect(await world.library.attribution(again)).toEqual({ origin: null, parent: null });
    expect(await world.stories.list(salma.id)).toHaveLength(1);
  });

  it("never carries a real name into the Remix, and leaves words equal to a Pseudonym alone", async () => {
    const hind = await world.parent("Hind", ["Adam", "Lina"]);
    const storyId = await world.story(
      hind,
      ["Adam", "Lina"],
      "Adam and Lina watch the robin under the sky",
      "en",
      ["Pistache, Adam's grey cat"],
    );
    const seriesId = await world.seriesOf(hind, storyId);
    await world.publish(hind, seriesId, [
      { shownAs: "pseudonym", pseudonym: "Robin" },
      { shownAs: "pseudonym", pseudonym: "Sky" },
    ]);
    // Omar's one child takes Adam's place; Lina stays, by her Pseudonym only.
    const created = await world.library.remix(omar.id, seriesId, input(omar, ["Sami"]));
    if (created.kind !== "created") throw new Error(created.kind);
    const story = await world.stories.get(omar.id, created.storyId);
    const text = story?.start.mode === "own-text" ? story.start.text : "";
    expect(text).toContain("Sami and Sky watch the robin under the sky");
    expect(story?.secondaryCharacters).toEqual(["Sky", "Pistache, Sami's grey cat"]);
    expect(JSON.stringify(story)).not.toMatch(/Adam|Lina/);
  });

  it("refuses a hidden or unknown Story, and more children than the cast", async () => {
    const two = await world.parent("Hind", ["Rim", "Taha"]);
    expect(await world.library.remix(two.id, original, input(two, ["Rim", "Taha"]))).toEqual({
      kind: "invalid",
      field: "children",
    });
    await world.library.report(original, "no-consent", "", "visitor");
    expect(await world.library.remix(omar.id, original, input(omar, ["Sami"]))).toEqual({
      kind: "not-found",
    });
  });
});
