import type { Ai, ImageRequest, SpeechRequest, TextRequest } from "./ai";

export type AiStep = "text" | "image" | "speech";

export type AiCall =
  | { step: "text"; request: TextRequest }
  | { step: "image"; request: ImageRequest }
  | { step: "speech"; request: SpeechRequest };

export interface FakeAi extends Ai {
  /** Every request received, oldest first, including failed ones. */
  readonly calls: readonly AiCall[];
  /** Make the nth call (1-based) of the given step fail. */
  failAt(step: AiStep, nth: number): void;
}

export interface FakeAiOptions {
  /** Text returned by every text call. */
  text?: string;
  /** Data URL returned by every image call. */
  image?: string;
  /** Runs before each call is answered, e.g. to look at the world mid-generation. */
  beforeCall?: (call: AiCall) => void | Promise<void>;
  /** Cost in USD reported by every call. */
  costUsd?: number | null;
}

/** What every speech call answers: a few MP3-ish bytes, recognisable in assertions. */
export const FAKE_AUDIO = Uint8Array.from([0x49, 0x44, 0x33, 0x04, 0x00]);

/** A 1x1 transparent PNG. */
export const FAKE_IMAGE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

export function createFakeAi(options: FakeAiOptions = {}): FakeAi {
  const calls: AiCall[] = [];
  const failures = new Set<string>();
  const counts: Record<AiStep, number> = { text: 0, image: 0, speech: 0 };

  async function record(call: AiCall): Promise<void> {
    calls.push(call);
    await options.beforeCall?.(call);
    counts[call.step] += 1;
    if (failures.has(`${call.step}:${counts[call.step]}`)) {
      throw new Error(`Fake AI failure at ${call.step} call ${counts[call.step]}`);
    }
  }

  return {
    calls,
    failAt(step, nth) {
      failures.add(`${step}:${nth}`);
    },
    async generateText(request) {
      await record({ step: "text", request });
      return { text: options.text ?? "Once upon a time.", costUsd: options.costUsd ?? 0 };
    },
    async generateImage(request) {
      await record({ step: "image", request });
      return { image: options.image ?? FAKE_IMAGE, costUsd: options.costUsd ?? 0 };
    },
    async generateSpeech(request) {
      await record({ step: "speech", request });
      return { audio: FAKE_AUDIO, type: "audio/mpeg", costUsd: options.costUsd ?? 0 };
    },
  };
}
