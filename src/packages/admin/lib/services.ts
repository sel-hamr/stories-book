import { createBilling, createPlans, createSubscriptions } from "../../billing/index";
import { createCatalogue } from "../../catalogue/index";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { type AccountContent, createAccounts } from "../../identity/accounts";
import type { Storage } from "../../storage/index";
import { createStoryRecords } from "../../stories/records";
import { createAuditLog } from "./audit";

/** The modules an admin action works through, all on one connection or transaction. */
export function servicesOn(db: Database, clock: Clock, storage: Storage, content?: AccountContent) {
  const billing = createBilling({ db, clock });
  return {
    billing,
    plans: createPlans({ db, clock }),
    subscriptions: createSubscriptions({ db, clock }),
    catalogue: createCatalogue({ db }),
    records: createStoryRecords({ db, billing, storage }),
    accounts: createAccounts({ db, content }),
    audit: createAuditLog({ db, clock }),
  };
}

export type Services = ReturnType<typeof servicesOn>;

/**
 * Runs an admin action and its audit entry in one transaction: either both are kept or neither,
 * so no action goes unlogged.
 */
export function transactional(db: Database, clock: Clock, storage: Storage) {
  return <T>(work: (services: Services) => Promise<T>): Promise<T> =>
    db.transaction((tx) => work(servicesOn(tx, clock, storage)));
}
