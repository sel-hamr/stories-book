import type { Ai } from "./ai";
import { IMAGE_MODEL, TEXT_MODEL } from "./models";

export interface OpenRouterConfig {
  apiKey: string;
  fetch?: typeof fetch;
}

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
    async generateImage({ prompt, references }) {
      const content: ContentPart[] = [
        { type: "text", text: prompt },
        ...references.map((url) => ({ type: "image_url" as const, image_url: { url } })),
      ];
      const data = await complete({
        model: IMAGE_MODEL,
        modalities: ["image", "text"],
        messages: [{ role: "user", content }],
      });
      const image = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (!image) throw new Error("OpenRouter returned no image");
      return { image, costUsd: data.usage?.cost ?? null };
    },
  };
}

/** The OpenRouter adapter configured from OPENROUTER_API_KEY. */
export function aiFromEnv(env: Partial<NodeJS.ProcessEnv> = process.env): Ai {
  const apiKey = env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY must be set to call the AI models.");
  return createOpenRouterAi({ apiKey });
}
