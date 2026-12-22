// The AI models are code constants, never admin settings (spec: implementation-core.md).
// Switching a model means editing the constant and deploying.
export const TEXT_MODEL = "anthropic/claude-sonnet-5.5";
export const IMAGE_MODEL = "openai/gpt-image-2";
/** Narration (ADR 0006): long-form multilingual reading, French, English and Arabic. */
export const SPEECH_MODEL = "elevenlabs/eleven-multilingual-v2";
/** A warm, calm narrator voice; the model reads every language with it. */
export const SPEECH_VOICE = "matilda";
