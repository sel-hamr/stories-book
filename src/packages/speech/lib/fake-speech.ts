import type { Speech, SpeechRequest } from "./speech";

export interface FakeSpeech extends Speech {
  /** Every request received, oldest first, including failed ones. */
  readonly calls: readonly SpeechRequest[];
  /** Make the nth call (1-based) fail. */
  failAt(nth: number): void;
  /** Runs before each call is answered, e.g. to stop a run mid-way. */
  beforeCall?: (request: SpeechRequest) => Promise<void>;
}

/** What every fake call answers: a few MP3-ish bytes, recognisable in assertions. */
export const FAKE_AUDIO = Uint8Array.from([0x49, 0x44, 0x33, 0x04, 0x00]);

export function createFakeSpeech({ costUsd = 0 }: { costUsd?: number } = {}): FakeSpeech {
  const calls: SpeechRequest[] = [];
  const failures = new Set<number>();
  const fake: FakeSpeech = {
    calls,
    failAt: (nth) => failures.add(nth),
    async speak(request) {
      calls.push(request);
      await fake.beforeCall?.(request);
      if (failures.has(calls.length)) {
        throw new Error(`Fake speech failure at call ${calls.length}`);
      }
      return { audio: FAKE_AUDIO, type: "audio/mpeg", costUsd };
    },
  };
  return fake;
}
