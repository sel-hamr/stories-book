// TEMPORARY production adapter: files on the local disk under STORAGE_DIR.
// Hosting and object storage are an open spec question (README, open question 5);
// replace this with the chosen object storage before going live.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { assertValidKey, type Storage } from "./storage";

export function createFilesystemStorage(rootDir: string): Storage {
  const root = resolve(rootDir);
  const pathOf = (key: string) => {
    assertValidKey(key);
    return join(root, ...key.split("/"));
  };
  return {
    async put(key, data) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, data);
    },
    async get(key) {
      try {
        return new Uint8Array(await readFile(pathOf(key)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    async delete(key) {
      await rm(pathOf(key), { force: true });
    },
  };
}

/** The filesystem adapter rooted at STORAGE_DIR. */
export function storageFromEnv(env: Partial<NodeJS.ProcessEnv> = process.env): Storage {
  const dir = env.STORAGE_DIR;
  if (!dir) throw new Error("STORAGE_DIR must be set to store files.");
  return createFilesystemStorage(dir);
}
