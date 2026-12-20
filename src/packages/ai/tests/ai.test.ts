import { describe, expect, it } from "vitest";
import { aiFromEnv, createOpenRouterAi, IMAGE_MODEL, TEXT_MODEL } from "../index";
import { createFakeAi, FAKE_IMAGE } from "../testing";

function recordingFetch(reply: unknown, status = 200) {
  const bodies: Record<string, unknown>[] = [];
  const fetch = async (_url: string | URL | Request, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify(reply), { status });
  };
  return { bodies, fetch };
}

describe("OpenRouter AI adapter", () => {
  it("generates text with the text model constant and reports the cost", async () => {
    const { bodies, fetch } = recordingFetch({
      choices: [{ message: { content: "A tale." } }],
      usage: { cost: 0.012 },
    });
    const ai = createOpenRouterAi({ apiKey: "sk-or", fetch });
    expect(await ai.generateText({ system: "Be kind", prompt: "Tell a story" })).toEqual({
      text: "A tale.",
      costUsd: 0.012,
    });
    expect(bodies[0]).toMatchObject({ model: TEXT_MODEL });
  });

  it("generates an image with the image model constant and the references", async () => {
    const { bodies, fetch } = recordingFetch({
      choices: [{ message: { content: null, images: [{ image_url: { url: FAKE_IMAGE } }] } }],
    });
    const ai = createOpenRouterAi({ apiKey: "sk-or", fetch });
    const result = await ai.generateImage({
      prompt: "A fox",
      references: ["https://x.test/a.png"],
    });
    expect(result).toEqual({ image: FAKE_IMAGE, costUsd: null });
    expect(bodies[0]).toMatchObject({ model: IMAGE_MODEL, modalities: ["image", "text"] });
    expect(JSON.stringify(bodies[0])).toContain("https://x.test/a.png");
  });

  it("surfaces provider errors", async () => {
    const { fetch } = recordingFetch({ error: "nope" }, 402);
    const ai = createOpenRouterAi({ apiKey: "sk-or", fetch });
    await expect(ai.generateText({ system: "", prompt: "" })).rejects.toThrow("(402)");
  });

  it("refuses to build without an API key", () => {
    expect(() => aiFromEnv({})).toThrow("OPENROUTER_API_KEY");
  });
});

describe("AI fake", () => {
  it("returns fixed results and records requests", async () => {
    const ai = createFakeAi({ text: "Page one." });
    expect((await ai.generateText({ system: "s", prompt: "p" })).text).toBe("Page one.");
    expect((await ai.generateImage({ prompt: "fox", references: ["ref"] })).image).toBe(FAKE_IMAGE);
    expect(ai.calls).toEqual([
      { step: "text", request: { system: "s", prompt: "p" } },
      { step: "image", request: { prompt: "fox", references: ["ref"] } },
    ]);
  });

  it("fails at the requested step", async () => {
    const ai = createFakeAi();
    ai.failAt("image", 2);
    await ai.generateImage({ prompt: "1", references: [] });
    await expect(ai.generateImage({ prompt: "2", references: [] })).rejects.toThrow(
      "Fake AI failure at image call 2",
    );
    await expect(ai.generateImage({ prompt: "3", references: [] })).resolves.toBeDefined();
  });
});
