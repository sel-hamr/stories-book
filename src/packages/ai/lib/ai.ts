export interface TextRequest {
  system: string;
  prompt: string;
}

export interface TextResult {
  text: string;
  /** Provider-reported cost in USD, when known. */
  costUsd: number | null;
}

export interface ImageRequest {
  prompt: string;
  /** Reference images (e.g. Avatars) as data URLs or https URLs. */
  references: string[];
  /** `hd` when the Plan allows HD illustrations. */
  quality: ImageQuality;
}

export type ImageQuality = "standard" | "hd";

export interface ImageResult {
  /** The generated image as a data URL. */
  image: string;
  costUsd: number | null;
}

/** The languages a Story is read aloud in. */
export type SpeechLanguage = "fr" | "en" | "ar";

export interface SpeechRequest {
  /** One page of Story text, read as it is. The model detects the language from the text. */
  text: string;
  language: SpeechLanguage;
}

export interface SpeechResult {
  audio: Uint8Array;
  /** The audio's media type, e.g. `audio/mpeg`. */
  type: string;
  costUsd: number | null;
}

/** AI adapter: every AI call goes through it, with the text, image and speech model constants. */
export interface Ai {
  generateText(request: TextRequest): Promise<TextResult>;
  generateImage(request: ImageRequest): Promise<ImageResult>;
  generateSpeech(request: SpeechRequest): Promise<SpeechResult>;
}
