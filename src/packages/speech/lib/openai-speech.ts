// Production Speech adapter: OpenAI's speech endpoint with the model and voice constants
// (ADR 0006). Mock mode (SPEECH_MODE=mock) answers locally in development.
import { createMockSpeech } from "./mock-speech";
import type { Speech, SpeechLanguage } from "./speech";

/** The text-to-speech model and voice are code constants, like the AI models. */
export const SPEECH_MODEL = "gpt-4o-mini-tts";
export const SPEECH_VOICE = "sage";

/** OpenAI bills about $0.015 a minute of speech, about 900 characters of read text. */
const USD_PER_CHARACTER = 0.015 / 900;

/** The endpoint refuses longer input; a page is far shorter. */
const MAX_INPUT = 4096;

const SPEECH_URL = "https://api.openai.com/v1/audio/speech";

const LANGUAGE_NAMES: Record<SpeechLanguage, string> = {
  fr: "French",
  en: "English",
  ar: "Modern Standard Arabic",
};

/** How the narrator reads: steered per language, the same warm voice for every Story. */
export function narratorInstructions(language: SpeechLanguage): string {
  return [
    `Read this page of a children's picture book aloud in ${LANGUAGE_NAMES[language]}.`,
    "Warm, gentle storyteller voice, unhurried, with clear pauses between sentences.",
    "Give characters light expression but never shout. Read the text exactly as written.",
  ].join(" ");
}

export interface OpenAiSpeechConfig {
  apiKey: string;
  fetch?: typeof fetch;
}

export function createOpenAiSpeech(config: OpenAiSpeechConfig): Speech {
  const send = config.fetch ?? fetch;
  return {
    async speak({ text, language }) {
      const input = text.trim();
      if (!input) throw new Error("Nothing to read aloud");
      if (input.length > MAX_INPUT) throw new Error("A page is too long to read aloud");
      const response = await send(SPEECH_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: SPEECH_MODEL,
          voice: SPEECH_VOICE,
          input,
          instructions: narratorInstructions(language),
          response_format: "mp3",
        }),
      });
      if (!response.ok) {
        throw new Error(`OpenAI speech failed (${response.status}): ${await response.text()}`);
      }
      const audio = new Uint8Array(await response.arrayBuffer());
      if (audio.length === 0) throw new Error("OpenAI speech returned no audio");
      return { audio, type: "audio/mpeg", costUsd: input.length * USD_PER_CHARACTER };
    },
  };
}

type SpeechEnv = Partial<Record<"SPEECH_MODE" | "NODE_ENV" | "OPENAI_API_KEY", string>>;

/**
 * The app's Speech: the mock with SPEECH_MODE=mock (development only, free, no network), else
 * OpenAI with OPENAI_API_KEY.
 */
export function speechFromEnv(env: SpeechEnv = process.env): Speech {
  if (env.SPEECH_MODE === "mock") {
    if (env.NODE_ENV === "production") {
      throw new Error("Mock speech is refused in production. Unset SPEECH_MODE.");
    }
    return createMockSpeech();
  }
  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY must be set to narrate Stories.");
  return createOpenAiSpeech({ apiKey });
}
