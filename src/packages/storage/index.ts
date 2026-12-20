// Storage adapter entry point. Production is a temporary local-filesystem adapter (STORAGE_DIR).
export { createFilesystemStorage, storageFromEnv } from "./lib/filesystem-storage";
export type { Storage } from "./lib/storage";
