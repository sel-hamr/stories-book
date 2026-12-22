// Catalogue entry point: the admin-managed Themes, Illustration Styles and Tones a Parent picks
// from, labelled in FR/EN/AR. Items are retired, never deleted.
export type {
  Catalogue,
  CatalogueInput,
  CatalogueItem,
  CatalogueKind,
  CatalogueLabels,
  SaveCatalogueResult,
} from "./lib/catalogue";
export { CATALOGUE_KINDS, CATALOGUE_LIMITS, createCatalogue } from "./lib/catalogue";
