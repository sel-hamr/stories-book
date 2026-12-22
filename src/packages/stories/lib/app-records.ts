import { getBilling } from "../../billing/server";
import { getDatabase } from "../../db/index";
import { storageFromEnv } from "../../storage/index";
import { createStoryRecords, type StoryRecords } from "./records";

let appRecords: StoryRecords | undefined;

/** The app's Story records, built on first use. */
export function getStoryRecords(): StoryRecords {
  appRecords ??= createStoryRecords({
    db: getDatabase(),
    billing: getBilling(),
    storage: storageFromEnv(),
  });
  return appRecords;
}
