import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCatalogue } from "../../catalogue/index";
import { createWorld, imagesOf, textOf, type World } from "./setup";

const PENCILS = { fr: "Crayons", en: "Pencils", ar: "أقلام" };

describe("stories: Themes, Styles and Tones come from the admin's catalogue", () => {
  let world: World;

  beforeEach(async () => {
    world = await createWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("offers the catalogue's active items, labelled, in the New Story choices", async () => {
    const catalogue = createCatalogue({ db: world.database.db });
    await catalogue.save({
      kind: "style",
      id: "pencils",
      labels: PENCILS,
      prompt: "coloured pencil",
    });
    await catalogue.setActive("tone", "funny", false);

    const choices = await world.stories.choices(world.accountId);
    expect(choices.styles.at(-1)).toEqual({ id: "pencils", labels: PENCILS });
    expect(choices.tones.map((tone) => tone.id)).toEqual(["adventure", "bedtime", "learning"]);
    expect(choices.themes[0]).toMatchObject({ id: "space", labels: { en: "Space trip" } });
  });

  it("draws with a Style an Admin added, telling the AI its prompt", async () => {
    const catalogue = createCatalogue({ db: world.database.db });
    await catalogue.save({
      kind: "style",
      id: "pencils",
      labels: PENCILS,
      prompt: "coloured pencil",
    });
    await catalogue.save({
      kind: "tone",
      id: "calm",
      labels: { fr: "Calme", en: "Calm", ar: "هادئة" },
      prompt: "calm and soothing",
    });

    await world.ready(world.input({ illustrationStyle: "pencils", tone: "calm" }));
    expect(
      imagesOf(world.ai.calls).every((image) => image.prompt.includes("coloured pencil")),
    ).toBe(true);
    expect(textOf(world.ai.calls)).toContain("Tone: calm and soothing");
  });

  it("tells the AI a Theme's premise as the Admin last wrote it", async () => {
    const catalogue = createCatalogue({ db: world.database.db });
    const space = await catalogue.find("theme", "space");
    if (!space) throw new Error("no space Theme");
    await catalogue.save({ ...space, prompt: "A picnic on the Moon with a friendly robot." });

    await world.ready(world.input({ start: { mode: "theme", theme: "space" } }));
    expect(textOf(world.ai.calls)).toContain("A picnic on the Moon with a friendly robot.");
  });

  it("refuses a retired or unknown Style, Tone or Theme", async () => {
    const catalogue = createCatalogue({ db: world.database.db });
    await catalogue.setActive("style", "cartoon", false);
    await catalogue.setActive("theme", "pirates", false);

    const create = (overrides: Parameters<World["input"]>[0]) =>
      world.stories.create(world.accountId, world.input(overrides));
    expect(await create({ illustrationStyle: "cartoon" })).toEqual({
      kind: "invalid",
      field: "options",
    });
    expect(await create({ tone: "grim" })).toEqual({ kind: "invalid", field: "options" });
    expect(await create({ start: { mode: "theme", theme: "pirates" } })).toEqual({
      kind: "invalid",
      field: "prompt",
    });
  });
});
