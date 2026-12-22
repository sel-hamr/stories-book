import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isPdf } from "../../pdf/index";
import { createStoryRecords } from "../../stories/records";
import { createRenderingWorld, PRO, type RenderingWorld } from "./world";

describe("rendering: a Story as a PDF", () => {
  let world: RenderingWorld;

  beforeEach(async () => {
    world = await createRenderingWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a Free Parent gets a watermarked PDF of a finished Story, every page with its picture", async () => {
    const parent = await world.parent();
    const storyId = await world.story(parent);

    const result = await world.rendering.pdf(parent.id, storyId);

    if (result.kind !== "pdf") throw new Error(result.kind);
    expect(result.pdf.variant).toBe("watermarked");
    expect(result.pdf.fileName).toBe("adam-the-sea-turtle.pdf");
    expect(isPdf(result.pdf.bytes)).toBe(true);
    const [html = ""] = world.pdf.documents;
    expect(html).toContain("Made with Stories Book");
    // The title is escaped, never markup.
    expect(html).toContain("Adam &amp; the Sea &lt;Turtle&gt;");
    expect(html).toContain("Adam swims with the turtle. (8)");
    // Cover plus 8 pages, each with the illustration inline.
    expect(html.match(/<img src="data:image\/png;base64,/g)).toHaveLength(9);
  });

  it("a Pro Parent gets a clean PDF", async () => {
    const parent = await world.parent();
    await world.billing.setOverride(parent.id, PRO, "Pro");
    const storyId = await world.story(parent);

    const result = await world.rendering.pdf(parent.id, storyId);

    expect(result).toMatchObject({ kind: "pdf", pdf: { variant: "clean" } });
    expect(world.pdf.documents[0]).not.toContain("Made with Stories Book");
  });

  it("an Arabic Story is laid out right-to-left, in Arabic", async () => {
    const parent = await world.parent();
    const storyId = await world.story(parent, "ar", "سبح آدم مع السلحفاة.");

    await world.rendering.pdf(parent.id, storyId);

    const [html = ""] = world.pdf.documents;
    expect(html).toMatch(/<html lang="ar" dir="rtl">/);
    expect(html).toContain("سبح آدم مع السلحفاة.");
    expect(html).toContain("صُنعت بواسطة Stories Book");
    expect(html).toContain("النهاية");
  });

  it("French and English Stories are left-to-right", async () => {
    const parent = await world.parent();
    const storyId = await world.story(parent, "fr", "Adam nage avec la tortue.");
    await world.rendering.pdf(parent.id, storyId);
    expect(world.pdf.documents[0]).toMatch(/<html lang="fr" dir="ltr">/);
    expect(world.pdf.documents[0]).toContain("Fait avec Stories Book");
  });

  it("is printed once per variant, then served from storage; the Plan picks the variant", async () => {
    const parent = await world.parent();
    const storyId = await world.story(parent);

    await world.rendering.pdf(parent.id, storyId);
    await world.rendering.pdf(parent.id, storyId);
    expect(world.pdf.documents).toHaveLength(1);

    await world.billing.setOverride(parent.id, PRO, "went Pro");
    expect(await world.rendering.pdf(parent.id, storyId)).toMatchObject({
      pdf: { variant: "clean" },
    });
    expect(world.pdf.documents).toHaveLength(2);
  });

  it("only the Story's own Parent gets it, and only once it is finished", async () => {
    const parent = await world.parent();
    const other = await world.parent();
    const storyId = await world.story(parent);
    expect(await world.rendering.pdf(other.id, storyId)).toEqual({ kind: "not-found" });

    const queued = await world.stories.create(parent.id, {
      start: { mode: "prompt", prompt: "Another adventure." },
      childIds: [parent.adamId],
      photos: { [parent.adamId]: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]) },
      transferConsent: true,
      length: "short",
      illustrationStyle: "watercolor",
      tone: "adventure",
      language: "en",
    });
    if (queued.kind !== "created") throw new Error(queued.kind);
    expect(await world.rendering.pdf(parent.id, queued.storyId)).toEqual({ kind: "not-ready" });
  });

  it("deleting the Story deletes its PDFs", async () => {
    const parent = await world.parent();
    const storyId = await world.story(parent);
    await world.rendering.pdf(parent.id, storyId);
    expect(world.storage.keys()).toContain(`stories/${storyId}/pdf/watermarked`);

    await world.stories.remove(parent.id, storyId);

    expect(world.storage.keys().filter((key) => key.includes(storyId))).toEqual([]);
  });

  it("deleting the Account purges its PDFs and narration", async () => {
    const parent = await world.parent();
    await world.billing.setOverride(parent.id, PRO, "Pro");
    const storyId = await world.story(parent);
    await world.rendering.pdf(parent.id, storyId);
    await world.rendering.addNarration(parent.id, storyId);
    await world.rendering.narrate(storyId);
    const records = createStoryRecords({
      db: world.database.db,
      billing: world.billing,
      storage: world.storage,
    });

    await records.purgeFiles(parent.id);

    expect(world.storage.keys().filter((key) => key.includes(storyId))).toEqual([]);
  });
});
