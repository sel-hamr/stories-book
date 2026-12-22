// Development-only speech: a short, quiet WAV tone per page, longer for longer text, so the reader's
// player can be tried with no network call and no cost.
import type { Speech } from "./speech";

const RATE = 8000;

/** A mono 16-bit PCM WAV: a soft 440 Hz tone that fades in and out. */
export function toneWav(seconds: number): Uint8Array {
  const samples = Math.round(seconds * RATE);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0, "ascii");
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write("WAVEfmt ", 8, "ascii");
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36, "ascii");
  buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    const fade = Math.min(1, i / 800, (samples - i) / 800);
    const value = Math.sin((2 * Math.PI * 440 * i) / RATE) * 2000 * fade;
    buffer.writeInt16LE(Math.round(value), 44 + i * 2);
  }
  return new Uint8Array(buffer);
}

export function createMockSpeech(): Speech {
  return {
    async speak({ text }) {
      if (!text.trim()) throw new Error("Nothing to read aloud");
      const seconds = Math.min(6, 1 + text.length / 60);
      return { audio: toneWav(seconds), type: "audio/wav", costUsd: 0 };
    },
  };
}
