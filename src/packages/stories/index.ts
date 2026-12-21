// Stories entry point: creating a Story (from a Theme, a prompt or own text), continuing a Series
// with the next Chapter, the library, deletion, generating it in the background (Avatars,
// text, one illustration per page, with retries and a Credit refund on failure) and reading it.

export {
  ILLUSTRATION_STYLES,
  type IllustrationStyle,
  MAX_SECONDARY_CHARACTERS,
  PAGE_COUNTS,
  PHOTO_PROVIDER,
  READING_LEVELS,
  type ReadingLevel,
  STORY_LANGUAGES,
  type StoryLanguage,
  THEMES,
  type Theme,
  TONES,
  type Tone,
} from "./lib/options";
export { createStories } from "./lib/stories";
export type {
  ChapterInput,
  ContinueResult,
  CreateStoryResult,
  InvalidField,
  PageImage,
  Quote,
  RemoveStoryResult,
  SeriesSummary,
  Stories,
  StoriesDependencies,
  StoryChoices,
  StoryInput,
  StoryPage,
  StoryStart,
  StoryStatus,
  StorySummary,
  StoryView,
} from "./lib/types";
