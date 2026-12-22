// Speech adapter entry point: text-to-speech for narration. Production is OpenAI's speech model;
// SPEECH_MODE=mock answers locally in development (ADR 0006).
export {
  createOpenAiSpeech,
  narratorInstructions,
  type OpenAiSpeechConfig,
  SPEECH_MODEL,
  SPEECH_VOICE,
  speechFromEnv,
} from "./lib/openai-speech";
export type { Speech, SpeechLanguage, SpeechRequest, SpeechResult } from "./lib/speech";
