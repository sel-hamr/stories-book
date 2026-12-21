import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { type Billing, createBilling } from "./billing";

let appBilling: Billing | undefined;

/** The app's Billing, built on first use. */
export function getBilling(): Billing {
  appBilling ??= createBilling({ db: getDatabase(), clock: systemClock });
  return appBilling;
}
