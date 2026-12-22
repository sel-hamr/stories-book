import { describe, expect, it } from "vitest";
import {
  aiFromEnv,
  createOpenRouterAi,
  IMAGE_MODEL,
  SPEECH_MODEL,
  SPEECH_VOICE,
  TEXT_MODEL,
} from "../index";
import { createFakeAi, FAKE_AUDIO, FAKE_IMAGE } from "../testing";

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
      quality: "standard",
    });
    expect(result).toEqual({ image: FAKE_IMAGE, costUsd: null });
    expect(bodies[0]).toMatchObject({ model: IMAGE_MODEL, modalities: ["image", "text"] });
    expect(JSON.stringify(bodies[0])).toContain("https://x.test/a.png");
  });

  it("asks for high quality on an HD image and medium otherwise", async () => {
    const reply = {
      choices: [{ message: { content: null, images: [{ image_url: { url: FAKE_IMAGE } }] } }],
    };
    const { bodies, fetch } = recordingFetch(reply);
    const ai = createOpenRouterAi({ apiKey: "sk-or", fetch });
    await ai.generateImage({ prompt: "A fox", references: [], quality: "hd" });
    await ai.generateImage({ prompt: "A fox", references: [], quality: "standard" });
    expect(bodies.map((body) => body.image_config)).toEqual([
      { quality: "high" },
      { quality: "medium" },
    ]);
  });

  it("reads a page aloud through OpenRouter's speech endpoint, as MP3, with an estimated cost", async () => {
    const urls: string[] = [];
    const bodies: Record<string, unknown>[] = [];
    const fetch = async (url: string | URL | Request, init?: RequestInit) => {
      urls.push(String(url));
      bodies.push(JSON.parse(String(init?.body)));
      return new Response(FAKE_AUDIO, { headers: { "Content-Type": "audio/mpeg" } });
    };
    const ai = createOpenRouterAi({ apiKey: "sk-or", fetch });

    const result = await ai.generateSpeech({ text: " كان يا ما كان. ", language: "ar" });

    expect(result.audio).toEqual(FAKE_AUDIO);
    expect(result.type).toBe("audio/mpeg");
    expect(result.costUsd).toBeGreaterThan(0);
    expect(urls).toEqual(["https://openrouter.ai/api/v1/audio/speech"]);
    expect(bodies[0]).toEqual({
      model: SPEECH_MODEL,
      voice: SPEECH_VOICE,
      input: "كان يا ما كان.",
      response_format: "mp3",
    });
  });

  it("refuses to read an empty page, and surfaces speech errors", async () => {
    const fetch = async () =>
      new Response('{"error":{"message":"Unknown voice"}}', { status: 400 });
    const ai = createOpenRouterAi({ apiKey: "sk-or", fetch });
    await expect(ai.generateSpeech({ text: "Hi", language: "en" })).rejects.toThrow("(400)");
    await expect(ai.generateSpeech({ text: "  ", language: "en" })).rejects.toThrow("Nothing");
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
    const image = await ai.generateImage({ prompt: "fox", references: ["ref"], quality: "hd" });
    expect(image.image).toBe(FAKE_IMAGE);
    expect(ai.calls).toEqual([
      { step: "text", request: { system: "s", prompt: "p" } },
      { step: "image", request: { prompt: "fox", references: ["ref"], quality: "hd" } },
    ]);
  });

  it("answers speech with fixed audio and records it", async () => {
    const ai = createFakeAi();
    const spoken = await ai.generateSpeech({ text: "Once.", language: "en" });
    expect(spoken).toEqual({ audio: FAKE_AUDIO, type: "audio/mpeg", costUsd: 0 });
    expect(ai.calls).toEqual([{ step: "speech", request: { text: "Once.", language: "en" } }]);
  });

  it("fails at the requested step", async () => {
    const ai = createFakeAi();
    ai.failAt("image", 2);
    await ai.generateImage({ prompt: "1", references: [], quality: "standard" });
    await expect(
      ai.generateImage({ prompt: "2", references: [], quality: "standard" }),
    ).rejects.toThrow("Fake AI failure at image call 2");
    await expect(
      ai.generateImage({ prompt: "3", references: [], quality: "standard" }),
    ).resolves.toBeDefined();
  });
});
