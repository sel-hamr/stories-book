import { describe, expect, it } from "vitest";
import { aiFromEnv, mockAiEnabled } from "../index";

const STORY_PROMPT = `Starring children:
- Adam, 6 years old. Loves: the sea
- Yasmine, 7 years old. Loves: stars

Language: French
Pages: exactly 12`;

describe("AI mode: AI_MODE=mock answers without OpenRouter, never in production", () => {
  it("answers a Story request with the asked number of pages, starring the children", async () => {
    const ai = aiFromEnv({ AI_MODE: "mock", NODE_ENV: "development", AI_MOCK_DELAY_MS: "0" });

    const { text, costUsd } = await ai.generateText({ system: "s", prompt: STORY_PROMPT });

    const story = JSON.parse(text);
    expect(story.pages).toHaveLength(12);
    expect(story.title).toContain("Adam");
    expect(story.pages[0].text).toContain("Yasmine");
    expect(costUsd).toBe(0);
  });

  it("draws a real PNG image, different for different prompts", async () => {
    const ai = aiFromEnv({ AI_MODE: "mock", NODE_ENV: "development", AI_MOCK_DELAY_MS: "0" });

    const fox = await ai.generateImage({ prompt: "A fox", references: [], quality: "standard" });
    const owl = await ai.generateImage({ prompt: "An owl", references: [], quality: "standard" });

    expect(fox.image).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
    expect(fox.image).not.toBe(owl.image);
  });

  it("reads a page as a short WAV tone, with no cost", async () => {
    const ai = aiFromEnv({ AI_MODE: "mock", NODE_ENV: "development", AI_MOCK_DELAY_MS: "0" });
    const { audio, type, costUsd } = await ai.generateSpeech({ text: "Hello", language: "en" });
    expect(type).toBe("audio/wav");
    expect(Buffer.from(audio.slice(0, 4)).toString("ascii")).toBe("RIFF");
    expect(costUsd).toBe(0);
  });

  it("needs no API key in mock mode, and refuses mock mode in production", () => {
    expect(mockAiEnabled({ AI_MODE: "mock", NODE_ENV: "development" })).toBe(true);
    expect(mockAiEnabled({ AI_MODE: "mock", NODE_ENV: "production" })).toBe(false);
    expect(() => aiFromEnv({ AI_MODE: "mock", NODE_ENV: "production" })).toThrow(
      "Mock AI is refused in production",
    );
  });
});
