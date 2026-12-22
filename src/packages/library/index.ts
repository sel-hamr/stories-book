// Library entry point: publishing a Series as a Public Story (consent, Pseudonyms), the public
// library (browse, read, Reports) and Remix. Moderation is its own entry point, for the admin panel.
export { createLibrary, type LibraryDependencies } from "./lib/library";
export { MAX_PSEUDONYM, MAX_SPELLINGS } from "./lib/names";
export { REPORTS_PER_HOUR, REPORTS_TO_HIDE } from "./lib/reports";
export {
  type Attribution,
  type AttributionLink,
  type Library,
  type LibraryQuery,
  type NameChoice,
  type PublicCard,
  type PublicChapter,
  type PublicName,
  type PublicStatus,
  type PublicStoryView,
  type PublishForm,
  type PublishInput,
  type PublishResult,
  REPORT_REASONS,
  type RemixResult,
  type ReportReason,
  type ReportResult,
  type Viewer,
} from "./lib/types";
