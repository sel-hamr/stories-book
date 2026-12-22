import { getChildren } from "../../children/server";
import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { storageFromEnv } from "../../storage/index";
import { getStories } from "../../stories/server";
import { createLibrary } from "./library";
import type { Library } from "./types";

let appLibrary: Library | undefined;

/** The app's Library, built on first use. */
export function getLibrary(): Library {
  appLibrary ??= createLibrary({
    db: getDatabase(),
    clock: systemClock,
    storage: storageFromEnv(),
    stories: getStories(),
    children: getChildren(),
  });
  return appLibrary;
}
