/** The languages a Story is narrated in. */
export type SpeechLanguage = "fr" | "en" | "ar";

export interface SpeechRequest {
  /** One page of Story text, read as it is. */
  text: string;
  language: SpeechLanguage;
}

export interface SpeechResult {
  audio: Uint8Array;
  /** The audio's media type, e.g. `audio/mpeg`. */
  type: string;
  /** Cost in USD, estimated from the characters read. */
  costUsd: number;
}

/** Speech adapter: every text-to-speech call goes through it, with the model constant. */
export interface Speech {
  speak(request: SpeechRequest): Promise<SpeechResult>;
}
