import { createLibrary } from "../../library/index";
import { createFakeStorage } from "../../storage/testing";
import type { AdminWorld } from "./world";

/** The Library on the admin world's database, as Parents and visitors use it. */
export function createLibraryOn(world: AdminWorld) {
  return createLibrary({
    db: world.database.db,
    clock: world.clock,
    storage: createFakeStorage(),
    stories: world.stories,
    children: world.children,
  });
}
