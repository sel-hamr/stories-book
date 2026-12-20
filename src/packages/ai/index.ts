// AI adapter entry point. All AI calls go through OpenRouter; the running app never uses a fake.
export type { Ai, ImageRequest, ImageResult, TextRequest, TextResult } from "./lib/ai";
export { IMAGE_MODEL, TEXT_MODEL } from "./lib/models";
export type { OpenRouterConfig } from "./lib/openrouter";
export { aiFromEnv, createOpenRouterAi } from "./lib/openrouter";
