import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createLibraryWorld, type LibraryWorld, type Parent } from "./world";

describe("library: browsing signed out", () => {
  let world: LibraryWorld;
  let amina: Parent;

  beforeEach(async () => {
    world = await createLibraryWorld();
    amina = await world.parent("Amina", ["Adam"]);
  });

  afterEach(async () => {
    await world.database.close();
  });

  async function published(text: string, language: "en" | "fr" = "en") {
    const seriesId = await world.seriesOf(
      amina,
      await world.story(amina, ["Adam"], text, language),
    );
    await world.publish(amina, seriesId);
    return seriesId;
  }

  it("lists visible Public Stories newest first, filtered by language and searched by shown title", async () => {
    const moon = await published("Adam and the Moon");
    const sea = await published("Adam sous la mer", "fr");
    const titles = async (query = {}) =>
      (await world.library.browse(query)).cards.map((card) => card.seriesId);

    expect(await titles()).toEqual([sea, moon]);
    expect(await titles({ language: "en" })).toEqual([moon]);
    expect(await titles({ q: "moon" })).toEqual([moon]);
    // The real name is not in the shown title, so it finds nothing.
    expect(await titles({ q: "adam" })).toEqual([]);
    expect(await titles({ tone: "funny" })).toEqual([]);
    expect(await titles({ readingLevel: "9-12" })).toHaveLength(2);
    expect(await titles({ readingLevel: "3-5" })).toEqual([]);
    expect(await titles({ q: "%" })).toEqual([]);
  });

  it("sorts by most direct Remixes", async () => {
    const moon = await published("Adam and the Moon");
    const sea = await published("Adam and the Sea");
    const omar = await world.parent("Omar", ["Sami"]);
    const created = await world.library.remix(omar.id, moon, {
      childIds: [omar.children.Sami as string],
      photos: { [omar.children.Sami as string]: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]) },
      transferConsent: true,
      length: "short",
      illustrationStyle: "watercolor",
      language: "en",
    });
    expect(created.kind).toBe("created");

    const { cards } = await world.library.browse({ sort: "remixed" });
    expect(cards.map((card) => [card.seriesId, card.remixes])).toEqual([
      [moon, 1],
      [sea, 0],
    ]);
  });

  it("leaves out Stories of banned Accounts", async () => {
    const moon = await published("Adam and the Moon");
    await world.ban(amina.id);
    expect((await world.library.browse({})).cards).toEqual([]);
    expect(await world.library.read(moon)).toBeNull();
    expect(await world.library.listed()).toEqual([]);
  });

  it("serves the illustrations of public Chapters only", async () => {
    const moon = await published("Adam and the Moon");
    const [card] = (await world.library.browse({})).cards;
    expect(await world.library.pageImage(moon, card?.coverStoryId ?? "", 1)).not.toBeNull();
    const privateStory = await world.story(amina, ["Adam"], "Private");
    expect(await world.library.pageImage(moon, privateStory, 1)).toBeNull();
  });
});
