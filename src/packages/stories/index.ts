// Stories entry point: creating a Story from a prompt, generating it in the background (Avatars,
// text, one illustration per page, with retries and a Credit refund on failure) and reading it.

export {
  ILLUSTRATION_STYLES,
  type IllustrationStyle,
  PAGE_COUNTS,
  PHOTO_PROVIDER,
  READING_LEVELS,
  type ReadingLevel,
  STORY_LANGUAGES,
  type StoryLanguage,
  TONES,
  type Tone,
} from "./lib/options";
export type {
  CreateStoryResult,
  PageImage,
  Quote,
  Stories,
  StoriesDependencies,
  StoryChoices,
  StoryInput,
  StoryPage,
  StoryStatus,
  StorySummary,
  StoryView,
} from "./lib/stories";
export { createStories } from "./lib/stories";
