import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { type Checkouts, createCheckouts } from "./checkouts";
import { paymentsFromEnv } from "./payments-from-env";

let appCheckouts: Checkouts | undefined;

/**
 * The app's Checkouts, built on first use. Throws when PAYMENTS_MODE=mock in production, so
 * a misconfigured production refuses every checkout and webhook.
 */
export function getCheckouts(): Checkouts {
  appCheckouts ??= createCheckouts({
    db: getDatabase(),
    payments: paymentsFromEnv(),
    clock: systemClock,
  });
  return appCheckouts;
}
