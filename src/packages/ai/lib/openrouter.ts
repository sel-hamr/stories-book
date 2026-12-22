import type { Ai, ImageQuality } from "./ai";
import { createMockAi } from "./mock-ai";
import { IMAGE_MODEL, SPEECH_MODEL, SPEECH_VOICE, TEXT_MODEL } from "./models";

export interface OpenRouterConfig {
  apiKey: string;
  fetch?: typeof fetch;
}

/** OpenRouter's `image_config.quality` for each of our qualities. */
const QUALITY: Record<ImageQuality, string> = { standard: "medium", hd: "high" };

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const SPEECH_URL = "https://openrouter.ai/api/v1/audio/speech";

/**
 * The speech endpoint streams the audio and reports no cost in the response. The model is billed
 * per character read (about $0.08 per 1000 at the time of ADR 0006), so the cost is estimated.
 */
const SPEECH_USD_PER_CHARACTER = 0.00008;

/** The speech model refuses longer input; a page is far shorter. */
const MAX_SPEECH_INPUT = 10_000;

type ContentPart =
  { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

interface ChatResponse {
  choices?: {
    message?: { content?: string | null; images?: { image_url?: { url?: string } }[] };
  }[];
  usage?: { cost?: number };
}

/** Production AI adapter: OpenRouter chat completions with the model constants. */
export function createOpenRouterAi(config: OpenRouterConfig): Ai {
  const send = config.fetch ?? fetch;

  const post = (url: string, body: Record<string, unknown>) =>
    send(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

  async function complete(body: Record<string, unknown>): Promise<ChatResponse> {
    const response = await post(OPENROUTER_URL, { ...body, usage: { include: true } });
    if (!response.ok) {
      throw new Error(`OpenRouter request failed (${response.status}): ${await response.text()}`);
    }
    return (await response.json()) as ChatResponse;
  }

  return {
    async generateText({ system, prompt }) {
      const data = await complete({
        model: TEXT_MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      });
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new Error("OpenRouter returned no text");
      return { text, costUsd: data.usage?.cost ?? null };
    },
    async generateImage({ prompt, references, quality }) {
      const content: ContentPart[] = [
        { type: "text", text: prompt },
        ...references.map((url) => ({ type: "image_url" as const, image_url: { url } })),
      ];
      const data = await complete({
        model: IMAGE_MODEL,
        modalities: ["image", "text"],
        image_config: { quality: QUALITY[quality] },
        messages: [{ role: "user", content }],
      });
      const image = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (!image) throw new Error("OpenRouter returned no image");
      return { image, costUsd: data.usage?.cost ?? null };
    },
    async generateSpeech({ text }) {
      const input = text.trim();
      if (!input) throw new Error("Nothing to read aloud");
      if (input.length > MAX_SPEECH_INPUT) throw new Error("A page is too long to read aloud");
      const response = await post(SPEECH_URL, {
        model: SPEECH_MODEL,
        voice: SPEECH_VOICE,
        input,
        response_format: "mp3",
      });
      if (!response.ok) {
        throw new Error(`OpenRouter speech failed (${response.status}): ${await response.text()}`);
      }
      const audio = new Uint8Array(await response.arrayBuffer());
      if (audio.length === 0) throw new Error("OpenRouter returned no audio");
      return { audio, type: "audio/mpeg", costUsd: input.length * SPEECH_USD_PER_CHARACTER };
    },
  };
}

type AiEnv = Partial<
  Record<"AI_MODE" | "AI_MOCK_DELAY_MS" | "NODE_ENV" | "OPENROUTER_API_KEY", string>
>;

/** Mock AI runs only with AI_MODE=mock, and never in production whatever the env says. */
export function mockAiEnabled(env: AiEnv = process.env): boolean {
  return env.AI_MODE === "mock" && env.NODE_ENV !== "production";
}

/**
 * The app's AI: the mock with AI_MODE=mock (development only, free, no network), else OpenRouter
 * with OPENROUTER_API_KEY.
 */
export function aiFromEnv(env: AiEnv = process.env): Ai {
  if (env.AI_MODE === "mock") {
    if (!mockAiEnabled(env)) throw new Error("Mock AI is refused in production. Unset AI_MODE.");
    return createMockAi({ delayMs: Number(env.AI_MOCK_DELAY_MS ?? 1500) || 0 });
  }
  const apiKey = env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY must be set to call the AI models.");
  return createOpenRouterAi({ apiKey });
}
