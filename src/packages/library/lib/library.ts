import type { Children } from "../../children/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { Storage } from "../../storage/index";
import type { Stories } from "../../stories/index";
import { createPublishing } from "./publishing";
import { createReading } from "./reading";
import { createRemix } from "./remix";
import { createReports } from "./reports";
import type { Library } from "./types";

export interface LibraryDependencies {
  db: Database;
  clock: Clock;
  storage: Storage;
  stories: Stories;
  children: Children;
}

export function createLibrary(deps: LibraryDependencies): Library {
  const publishing = createPublishing(deps);
  const reading = createReading(deps);
  /** The visible Series with its public Chapters, or null. */
  const visible = async (seriesId: string) => {
    const found = await reading.find(seriesId);
    if (!found?.visible) return null;
    const chapters = await reading.publicOf(found.row);
    return chapters.length > 0 ? { row: found.row, chapters } : null;
  };
  const { report } = createReports(deps, async (seriesId) => (await visible(seriesId)) !== null);
  const { remix, remixQuote } = createRemix(deps, visible);
  return {
    publishForm: publishing.publishForm,
    publish: publishing.publish,
    unpublish: publishing.unpublish,
    status: publishing.status,
    attribution: reading.attribution,
    browse: reading.browse,
    read: reading.read,
    pageImage: reading.pageImage,
    listed: reading.listed,
    report,
    remix,
    remixQuote,
  };
}
