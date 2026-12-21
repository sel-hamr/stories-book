// AI adapter entry point. All AI calls go through OpenRouter; AI_MODE=mock answers locally in development.
export type {
  Ai,
  ImageQuality,
  ImageRequest,
  ImageResult,
  TextRequest,
  TextResult,
} from "./lib/ai";
export { IMAGE_MODEL, TEXT_MODEL } from "./lib/models";
export type { OpenRouterConfig } from "./lib/openrouter";
export { aiFromEnv, createOpenRouterAi, mockAiEnabled } from "./lib/openrouter";
