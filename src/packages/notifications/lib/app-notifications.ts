import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { createNotifications, type Notifications } from "./notifications";

let appNotifications: Notifications | undefined;

/** The app's in-app notifications, built on first use. */
export function getNotifications(): Notifications {
  appNotifications ??= createNotifications({ db: getDatabase(), clock: systemClock });
  return appNotifications;
}
