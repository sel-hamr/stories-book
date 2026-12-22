// Development-only AI: answers like the models would, with no network call and no cost.
// A Story request gets a JSON story with the asked number of pages starring the named children;
// an image request gets a plain coloured PNG, its colour derived from the prompt; speech is a
// short tone.
import { crc32, deflateSync } from "node:zlib";
import type { Ai } from "./ai";
import { mockSpeech } from "./mock-speech";

export interface MockAiOptions {
  /** Waits this long before each answer, so pages appear one by one like in production. */
  delayMs?: number;
}

const SIZE = 256;

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** A SIZE×SIZE PNG in one soft colour picked from the text. */
function solidPng(seed: string): string {
  const hue = crc32(seed) % 360;
  const [r, g, b] = hslToRgb(hue / 360, 0.55, 0.72);
  const row = Buffer.alloc(1 + SIZE * 3);
  for (let x = 0; x < SIZE; x += 1) row.set([r, g, b], 1 + x * 3);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(Array(SIZE).fill(row)))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

/** Reads the page count and the children's names from a Story request. */
function mockStory(prompt: string): string {
  const pages = Number(/Pages: exactly (\d+)/.exec(prompt)?.[1] ?? 8);
  const names = [...prompt.matchAll(/^- (.+?), \d+ years old/gm)].map((match) => match[1]);
  const cast = names.length > 0 ? names.join(" & ") : "Our heroes";
  return JSON.stringify({
    title: `${cast} and the Mock Adventure`,
    pages: Array.from({ length: pages }, (_, index) => ({
      text: `(Mock page ${index + 1} of ${pages}) ${cast} take one more step on their adventure.`,
      illustration: `${cast} on page ${index + 1} of a gentle adventure.`,
    })),
  });
}

export function createMockAi({ delayMs = 0 }: MockAiOptions = {}): Ai {
  const wait = () => new Promise((resolve) => setTimeout(resolve, delayMs));
  return {
    async generateText({ prompt }) {
      await wait();
      return { text: mockStory(prompt), costUsd: 0 };
    },
    async generateImage({ prompt }) {
      await wait();
      return { image: solidPng(prompt), costUsd: 0 };
    },
    async generateSpeech({ text }) {
      await wait();
      return mockSpeech(text);
    },
  };
}
