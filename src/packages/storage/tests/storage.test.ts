import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFilesystemStorage, type Storage } from "../index";
import { createFakeStorage } from "../testing";

const bytes = (text: string) => new TextEncoder().encode(text);

let tempDir: string;
beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "stories-storage-"));
});
afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

const adapters: [string, () => Storage][] = [
  ["fake", () => createFakeStorage()],
  ["filesystem", () => createFilesystemStorage(tempDir)],
];

describe.each(adapters)("%s storage", (_name, create) => {
  it("stores, reads back and deletes files by key", async () => {
    const storage = create();
    await storage.put("photos/child-1.png", bytes("photo"));
    expect(await storage.get("photos/child-1.png")).toEqual(bytes("photo"));
    await storage.delete("photos/child-1.png");
    expect(await storage.get("photos/child-1.png")).toBeNull();
    await expect(storage.delete("photos/child-1.png")).resolves.toBeUndefined();
  });

  it("refuses keys that escape the store", async () => {
    const storage = create();
    await expect(storage.put("../outside.txt", bytes("x"))).rejects.toThrow("Invalid storage key");
    await expect(storage.get("a//b")).rejects.toThrow("Invalid storage key");
  });
});

describe("fake storage", () => {
  it("records deletions so tests can assert a photo was removed", async () => {
    const storage = createFakeStorage();
    await storage.put("photos/a.png", bytes("a"));
    await storage.put("avatars/a.png", bytes("a"));
    await storage.delete("photos/a.png");
    await storage.delete("photos/never-stored.png");
    expect(storage.deleted).toEqual(["photos/a.png"]);
    expect(storage.keys()).toEqual(["avatars/a.png"]);
  });
});
