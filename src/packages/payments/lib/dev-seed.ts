import { systemClock } from "../../clock/index";
import type { Database } from "../../db/index";
import { createCommerce } from "./commerce";
import { createMockPayments } from "./mock-payments";

/**
 * Puts a test Account on Pro monthly the way a Parent gets there: a mock card checkout, paid.
 * Does nothing when the Account already has a Subscription. Development seeding only.
 */
export async function seedProSubscription(db: Database, accountId: string): Promise<void> {
  const commerce = createCommerce({
    db,
    payments: createMockPayments({ webhookSecret: crypto.randomUUID() }),
    clock: systemClock,
    // A card checkout stores no file.
    storage: { put: async () => {}, get: async () => null, delete: async () => {} },
    // A paid checkout sends no email.
    email: { send: async () => {} },
    appUrl: "http://localhost",
  });
  const started = await commerce.buyPro(accountId, "monthly", {
    returnUrl: "/account",
    locale: "fr",
  });
  if (started.kind !== "checkout") return;
  const checkout = await commerce.checkouts.find(started.session.reference);
  if (!checkout) return;
  await commerce.checkouts.record({
    id: `seed:${checkout.reference}`,
    type: "payment.succeeded",
    reference: checkout.reference,
    amountMinor: checkout.amountMinor,
  });
}
