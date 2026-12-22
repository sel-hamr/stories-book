import { systemClock } from "../../clock/index";
import { getDatabase } from "../../db/index";
import { emailFromEnv } from "../../email/index";
import { storageFromEnv } from "../../storage/index";
import type { Checkouts } from "./checkouts";
import { type Commerce, createCommerce } from "./commerce";
import { bankFromEnv, paymentsFromEnv, youCanPayFromEnv } from "./payments-from-env";

let appCommerce: Commerce | undefined;

/**
 * The app's Commerce, built on first use. Throws when PAYMENTS_MODE=mock in production, so
 * a misconfigured production refuses every checkout and webhook.
 */
export function getCommerce(): Commerce {
  if (appCommerce) return appCommerce;
  const appUrl = process.env.BETTER_AUTH_URL;
  if (!appUrl) throw new Error("BETTER_AUTH_URL must be set: payment emails link to the app.");
  appCommerce = createCommerce({
    db: getDatabase(),
    payments: paymentsFromEnv(),
    youcanpay: youCanPayFromEnv(),
    bank: bankFromEnv(),
    storage: storageFromEnv(),
    clock: systemClock,
    email: emailFromEnv(),
    appUrl,
  });
  return appCommerce;
}

/** The app's Checkouts: those of its Commerce, so every webhook applies its purchase. */
export function getCheckouts(): Checkouts {
  return getCommerce().checkouts;
}
