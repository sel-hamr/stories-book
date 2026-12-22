import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { emailFromEnv } from "../../email/index";
import { paymentsFromEnv } from "../../payments/index";
import { storageFromEnv } from "../../storage/index";
import { createAdmin } from "./admin";
import type { Admin } from "./types";

let appAdmin: Admin | undefined;

/** The app's Admin, built on first use. */
export function getAdmin(): Admin {
  if (appAdmin) return appAdmin;
  const appUrl = process.env.BETTER_AUTH_URL;
  if (!appUrl) throw new Error("BETTER_AUTH_URL must be set: admin emails link to the app.");
  appAdmin = createAdmin({
    db: getDatabase(),
    clock: systemClock,
    email: emailFromEnv(),
    storage: storageFromEnv(),
    payments: paymentsFromEnv(),
    appUrl,
  });
  return appAdmin;
}
