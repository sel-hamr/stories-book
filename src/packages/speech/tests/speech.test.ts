import { describe, expect, it } from "vitest";
import { createOpenAiSpeech, SPEECH_MODEL, SPEECH_VOICE, speechFromEnv } from "../index";
import { createFakeSpeech, FAKE_AUDIO } from "../testing";

function recordingFetch(reply: Uint8Array | string, status = 200) {
  const bodies: Record<string, unknown>[] = [];
  const fetch = async (_url: string | URL | Request, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)));
    return new Response(reply as BodyInit, { status });
  };
  return { bodies, fetch };
}

describe("OpenAI speech adapter", () => {
  it("reads a page with the model and voice constants, as MP3, and estimates the cost", async () => {
    const { bodies, fetch } = recordingFetch(FAKE_AUDIO);
    const speech = createOpenAiSpeech({ apiKey: "sk", fetch });

    const result = await speech.speak({ text: " Il était une fois. ", language: "fr" });

    expect(result.audio).toEqual(FAKE_AUDIO);
    expect(result.type).toBe("audio/mpeg");
    expect(result.costUsd).toBeGreaterThan(0);
    expect(bodies[0]).toMatchObject({
      model: SPEECH_MODEL,
      voice: SPEECH_VOICE,
      input: "Il était une fois.",
      response_format: "mp3",
    });
    expect(String(bodies[0]?.instructions)).toContain("French");
  });

  it("asks for Arabic in Arabic Stories", async () => {
    const { bodies, fetch } = recordingFetch(FAKE_AUDIO);
    await createOpenAiSpeech({ apiKey: "sk", fetch }).speak({
      text: "كان يا ما كان",
      language: "ar",
    });
    expect(String(bodies[0]?.instructions)).toContain("Arabic");
  });

  it("surfaces provider errors and refuses empty pages", async () => {
    const { fetch } = recordingFetch("quota", 429);
    const speech = createOpenAiSpeech({ apiKey: "sk", fetch });
    await expect(speech.speak({ text: "Hi", language: "en" })).rejects.toThrow("(429)");
    await expect(speech.speak({ text: "  ", language: "en" })).rejects.toThrow("Nothing");
  });

  it("needs a key, and mock mode only outside production", async () => {
    expect(() => speechFromEnv({})).toThrow("OPENAI_API_KEY");
    expect(() => speechFromEnv({ SPEECH_MODE: "mock", NODE_ENV: "production" })).toThrow(
      "refused in production",
    );
    const mock = speechFromEnv({ SPEECH_MODE: "mock", NODE_ENV: "development" });
    const { audio, type } = await mock.speak({ text: "Hello", language: "en" });
    expect(type).toBe("audio/wav");
    expect(Buffer.from(audio.slice(0, 4)).toString("ascii")).toBe("RIFF");
  });
});

describe("speech fake", () => {
  it("records requests and fails where told", async () => {
    const speech = createFakeSpeech();
    speech.failAt(2);
    await speech.speak({ text: "one", language: "en" });
    await expect(speech.speak({ text: "two", language: "en" })).rejects.toThrow("call 2");
    expect(speech.calls.map((call) => call.text)).toEqual(["one", "two"]);
  });
});
