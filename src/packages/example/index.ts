// Entry point: the package's public interface.
// Copy-me template: a module backed by Postgres that takes its adapters as dependencies.
// Duplicate this package or delete it (with its `example_note` table in the db schema).
export type { Note, Notes, NotesDependencies } from "./lib/notes";
export { createNotes } from "./lib/notes";
