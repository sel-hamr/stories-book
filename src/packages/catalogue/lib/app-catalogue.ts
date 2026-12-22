import { getDatabase } from "../../db/index";
import { type Catalogue, createCatalogue } from "./catalogue";

let appCatalogue: Catalogue | undefined;

/** The app's catalogue, built on first use. */
export function getCatalogue(): Catalogue {
  appCatalogue ??= createCatalogue({ db: getDatabase() });
  return appCatalogue;
}
