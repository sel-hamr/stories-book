import { getBilling } from "../../billing/server";
import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { type Children, createChildren } from "./children";

let appChildren: Children | undefined;

/** The app's Children, built on first use. */
export function getChildren(): Children {
  appChildren ??= createChildren({ db: getDatabase(), clock: systemClock, billing: getBilling() });
  return appChildren;
}
