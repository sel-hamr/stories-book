import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createLibraryWorld, type LibraryWorld, type Parent } from "./world";

describe("library: publishing a Series", () => {
  let world: LibraryWorld;
  let amina: Parent;

  beforeEach(async () => {
    world = await createLibraryWorld();
    amina = await world.parent("Amina", ["Adam", "Lina"]);
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("records the consent with the children's names and shows each by Pseudonym", async () => {
    const storyId = await world.story(amina, ["Adam", "Lina"], "ADAM and Lina fly; adam waves");
    const seriesId = await world.seriesOf(amina, storyId);

    const form = await world.library.publishForm(amina.id, seriesId);
    expect(form?.cast.map((child) => child.name)).toEqual(["Adam", "Lina"]);
    await world.library.publish(amina.id, seriesId, {
      names: [
        { shownAs: "pseudonym", pseudonym: "Robin" },
        { shownAs: "real", pseudonym: "Sky" },
      ],
      consent: true,
    });

    const read = await world.library.read(seriesId);
    expect(read?.title).toBe("Robin and Lina fly; Robin waves");
    expect(read?.starring).toEqual(["Robin", "Lina"]);
    expect(read?.chapterList[0]?.pages[0]?.text).toBe("Page 1: Robin and Lina fly; Robin waves.");
    const [consent] = (await world.consents(amina.id)).filter((c) => c.type === "publishing");
    expect(consent?.details).toMatchObject({
      seriesId,
      children: [
        { name: "Adam", shownAs: "pseudonym", pseudonym: "Robin" },
        { name: "Lina", shownAs: "real", pseudonym: "Sky" },
      ],
    });
  });

  it("refuses without consent, or with a Pseudonym that is a name of the cast", async () => {
    const seriesId = await world.seriesOf(amina, await world.story(amina, ["Adam"], "Adam"));
    const pseudonym = (name: string) => [{ shownAs: "pseudonym" as const, pseudonym: name }];
    expect(
      await world.library.publish(amina.id, seriesId, {
        names: pseudonym("Robin"),
        consent: false,
      }),
    ).toEqual({ kind: "consent-required" });
    expect(
      await world.library.publish(amina.id, seriesId, { names: pseudonym("adam"), consent: true }),
    ).toEqual({ kind: "invalid-names" });
    expect(await world.library.read(seriesId)).toBeNull();
    const other = await world.parent("Omar", []);
    expect(
      await world.library.publish(other.id, seriesId, { names: pseudonym("Robin"), consent: true }),
    ).toEqual({ kind: "not-found" });
  });

  it("replaces Arabic names whole, with vowel marks and a one-letter prefix, and listed spellings", async () => {
    const yasmine = await world.parent("Yasmine", ["ياسين"]);
    const storyId = await world.story(
      yasmine,
      ["ياسين"],
      "ذهب يَاسِين مع صديقه وياسين يضحك، ويحب Yassine الياسمين",
      "ar",
    );
    const seriesId = await world.seriesOf(yasmine, storyId);
    await world.publish(yasmine, seriesId, [
      { shownAs: "pseudonym", pseudonym: "نور", spellings: ["Yassine"] },
    ]);
    expect((await world.library.read(seriesId))?.title).toBe(
      "ذهب نور مع صديقه ونور يضحك، ويحب نور الياسمين",
    );
  });

  it("later Chapters go public with the Series, unless they star a child the consent didn't name", async () => {
    const first = await world.story(amina, ["Adam"], "Adam");
    const seriesId = await world.seriesOf(amina, first);
    await world.publish(amina, seriesId);
    const second = await world.chapter(amina, first, "Adam again");
    expect((await world.library.read(seriesId))?.chapters).toBe(2);

    await world.chapter(amina, second, "Adam and Lina", ["Lina"]);
    expect((await world.library.read(seriesId))?.chapters).toBe(2);

    await world.publish(amina, seriesId);
    const read = await world.library.read(seriesId);
    expect(read?.chapters).toBe(3);
    expect(read?.chapterList[2]?.title).not.toContain("Lina");
  });

  it("an Admin reads a hidden Public Story, but not an unpublished one (private again)", async () => {
    const seriesId = await world.seriesOf(amina, await world.story(amina, ["Adam"], "Adam"));
    await world.publish(amina, seriesId);
    await world.library.report(seriesId, "no-consent", "", "visitor");
    expect(await world.library.read(seriesId)).toBeNull();
    expect(await world.library.read(seriesId, { admin: true })).toMatchObject({ visible: false });
    await world.library.unpublish(amina.id, seriesId);
    expect(await world.library.read(seriesId, { admin: true })).toBeNull();
    expect(await world.moderation.reported()).toEqual([]);
  });

  it("publishing again keeps the first date for 'newest' but moves the sitemap's date", async () => {
    const seriesId = await world.seriesOf(amina, await world.story(amina, ["Adam"], "Adam"));
    await world.publish(amina, seriesId);
    const first = world.clock.now();
    world.clock.advance({ days: 3 });
    await world.publish(amina, seriesId, [{ shownAs: "pseudonym", pseudonym: "Sky" }]);
    expect((await world.library.read(seriesId))?.publishedAt).toEqual(first);
    expect(await world.library.listed()).toEqual([{ seriesId, updatedAt: world.clock.now() }]);
  });

  it("unpublishing takes it out of the library; the owner still sees it", async () => {
    const seriesId = await world.seriesOf(amina, await world.story(amina, ["Adam"], "Adam"));
    await world.publish(amina, seriesId);
    expect(await world.library.unpublish(amina.id, seriesId)).toBe("done");
    expect(await world.library.read(seriesId)).toBeNull();
    expect((await world.library.browse({})).cards).toEqual([]);
    expect(await world.library.read(seriesId, { accountId: amina.id })).toMatchObject({
      visible: false,
      mine: true,
    });
  });
});
