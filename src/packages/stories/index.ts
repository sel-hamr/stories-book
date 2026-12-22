// Stories entry point: creating a Story (from a Theme, a prompt or own text), continuing a Series
// with the next Chapter, the library, deletion, generating it in the background (Avatars,
// text, one illustration per page, with retries and a Credit refund on failure) and reading it.

export { derivedKeys, imageTypeOf, type PdfVariant, toDataUrl } from "./lib/files";
export {
  MAX_SECONDARY_CHARACTERS,
  PAGE_COUNTS,
  PHOTO_PROVIDER,
  READING_LEVELS,
  type ReadingLevel,
  STORY_LANGUAGES,
  type StoryLanguage,
} from "./lib/options";
export { createStories } from "./lib/stories";
export type {
  CatalogueChoice,
  ChapterInput,
  ContinueResult,
  CreateStoryResult,
  InvalidField,
  PageImage,
  Quote,
  RemixInput,
  RemixSource,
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
