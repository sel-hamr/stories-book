import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { type Catalogue, createCatalogue } from "../index";

const LABELS = { fr: "Crayons de couleur", en: "Coloured pencils", ar: "أقلام ملوّنة" };

describe("catalogue: Themes, Illustration Styles and Tones as admin data", () => {
  let database: TestDatabase;
  let catalogue: Catalogue;

  beforeEach(async () => {
    database = await createTestDatabase();
    catalogue = createCatalogue({ db: database.db });
  });

  afterEach(async () => {
    await database.close();
  });

  it("starts with the Styles, Tones and Themes that used to be code, in order", async () => {
    const styles = await catalogue.list("style");
    expect(styles.map((style) => style.id)).toEqual([
      "watercolor",
      "cartoon",
      "storybook",
      "paper-cut",
    ]);
    expect(styles[0]?.labels).toEqual({ fr: "Aquarelle", en: "Watercolor", ar: "ألوان مائية" });
    expect((await catalogue.list("tone")).map((tone) => tone.id)).toContain("bedtime");
    const space = await catalogue.find("theme", "space");
    expect(space?.prompt).toMatch(/rocket/);
  });

  it("adds an item at the end and edits it, translated in FR, EN and AR", async () => {
    const added = await catalogue.save({
      kind: "style",
      id: "pencils",
      labels: LABELS,
      prompt: "coloured pencil",
    });
    expect(added).toEqual({ kind: "saved" });
    expect((await catalogue.list("style")).at(-1)).toMatchObject({
      id: "pencils",
      labels: LABELS,
      active: true,
    });

    await catalogue.save({
      kind: "style",
      id: "pencils",
      labels: { ...LABELS, en: "Pencils" },
      prompt: "pencil",
    });
    expect(await catalogue.find("style", "pencils")).toMatchObject({
      labels: { en: "Pencils" },
      prompt: "pencil",
    });
  });

  it("refuses an item missing a translation, a prompt or a clean id", async () => {
    expect(
      await catalogue.save({
        kind: "tone",
        id: "calm",
        labels: { ...LABELS, ar: " " },
        prompt: "calm",
      }),
    ).toEqual({ kind: "invalid", field: "labels" });
    expect(await catalogue.save({ kind: "tone", id: "calm", labels: LABELS, prompt: "" })).toEqual({
      kind: "invalid",
      field: "prompt",
    });
    expect(
      await catalogue.save({ kind: "tone", id: "Calm Tone!", labels: LABELS, prompt: "calm" }),
    ).toEqual({
      kind: "invalid",
      field: "id",
    });
  });

  it("retires an item: gone from the choices, still known to the Stories made with it", async () => {
    expect(await catalogue.setActive("tone", "funny", false)).toBe(true);
    expect((await catalogue.list("tone")).map((tone) => tone.id)).not.toContain("funny");
    expect(await catalogue.isActive("tone", "funny")).toBe(false);
    expect(await catalogue.find("tone", "funny")).toMatchObject({ active: false, prompt: "funny" });
    expect(
      (await catalogue.list("tone", { includeRetired: true })).map((tone) => tone.id),
    ).toContain("funny");

    await catalogue.setActive("tone", "funny", true);
    expect(await catalogue.isActive("tone", "funny")).toBe(true);
    expect(await catalogue.setActive("tone", "nope", false)).toBe(false);
  });
});
