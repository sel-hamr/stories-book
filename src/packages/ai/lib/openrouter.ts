import type { Ai, ImageQuality } from "./ai";
import { createMockAi } from "./mock-ai";
import { IMAGE_MODEL, TEXT_MODEL } from "./models";

export interface OpenRouterConfig {
  apiKey: string;
  fetch?: typeof fetch;
}

/** OpenRouter's `image_config.quality` for each of our qualities. */
const QUALITY: Record<ImageQuality, string> = { standard: "medium", hd: "high" };

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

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

  async function complete(body: Record<string, unknown>): Promise<ChatResponse> {
    const response = await send(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...body, usage: { include: true } }),
    });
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
