// AI adapter entry point. All AI calls (text, images, speech) go through OpenRouter; AI_MODE=mock
// answers locally in development.
export type {
  Ai,
  ImageQuality,
  ImageRequest,
  ImageResult,
  SpeechLanguage,
  SpeechRequest,
  SpeechResult,
  TextRequest,
  TextResult,
} from "./lib/ai";
export { IMAGE_MODEL, SPEECH_MODEL, SPEECH_VOICE, TEXT_MODEL } from "./lib/models";
export type { OpenRouterConfig } from "./lib/openrouter";
export { aiFromEnv, createOpenRouterAi, mockAiEnabled } from "./lib/openrouter";
