import { assertValidKey, type Storage } from "./storage";

export interface FakeStorage extends Storage {
  /** Keys currently stored, sorted. */
  keys(): string[];
  /** Keys deleted while they were stored, oldest first. */
  readonly deleted: readonly string[];
}

export function createFakeStorage(): FakeStorage {
  const files = new Map<string, Uint8Array>();
  const deleted: string[] = [];
  return {
    deleted,
    async put(key, data) {
      assertValidKey(key);
      files.set(key, new Uint8Array(data));
    },
    async get(key) {
      assertValidKey(key);
      const data = files.get(key);
      return data ? new Uint8Array(data) : null;
    },
    async delete(key) {
      assertValidKey(key);
      if (files.delete(key)) deleted.push(key);
    },
    keys: () => [...files.keys()].sort(),
  };
}
