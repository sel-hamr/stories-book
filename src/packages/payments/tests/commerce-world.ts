import { type Billing, createBilling } from "../../billing/index";
import { type Children, createChildren } from "../../children/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import { createFakeStorage, type FakeStorage } from "../../storage/testing";
import { type Commerce, createCommerce, type WebhookResult } from "../index";
import { createFakePayments, type FakePayments, type SignedWebhook } from "../testing";

export const START = new Date("2026-01-15T10:00:00Z");
export const PARENT_EMAIL = "amina@example.com";
export const BANK = {
  holder: "Stories Book SARL",
  bank: "Attijariwafa bank",
  rib: "007 780 0001234567890123 45",
};
const OPTIONS = { returnUrl: "/account", locale: "en" as const };

export interface CommerceWorld {
  database: TestDatabase;
  clock: FakeClock;
  payments: FakePayments;
  /** The YouCan Pay provider's fake. */
  youcanpay: FakePayments;
  storage: FakeStorage;
  email: FakeEmail;
  billing: Billing;
  children: Children;
  commerce: Commerce;
  accountId: string;
  post(delivery: SignedWebhook): Promise<WebhookResult>;
  /** Buys Pro and posts the provider's success webhook. Returns the checkout reference. */
  goPro(period?: "monthly" | "yearly"): Promise<string>;
  /** Buys the Credit Pack and posts the success webhook. */
  buyPack(): Promise<string>;
  /** Posts the provider's outcome of the last renewal charge sent. */
  answerCharge(type: "renewal.succeeded" | "renewal.failed"): Promise<WebhookResult>;
}

export async function createCommerceWorld(): Promise<CommerceWorld> {
  const database = await createTestDatabase();
  const { db } = database;
  const clock = createFakeClock(START);
  const payments = createFakePayments({ webhookSecret: "whsec" });
  const youcanpay = createFakePayments({ webhookSecret: "ycp-secret" });
  const email = createFakeEmail();
  const billing = createBilling({ db, clock });
  const children = createChildren({ db, clock, billing });
  const storage = createFakeStorage();
  const commerce = createCommerce({
    db,
    payments,
    youcanpay,
    bank: BANK,
    storage,
    clock,
    email,
    appUrl: "https://app.test",
  });
  const accountId = crypto.randomUUID();
  await db.insert(authUser).values({ id: accountId, name: "Amina", email: PARENT_EMAIL });
  await billing.enroll(accountId);

  const post = ({ body, headers }: SignedWebhook) =>
    commerce.handleWebhook(
      new Request("https://app.test/api/payments/webhook", { method: "POST", headers, body }),
    );

  async function pay(started: Awaited<ReturnType<Commerce["buyPro"]>>): Promise<string> {
    if (started.kind !== "checkout") throw new Error(`no checkout: ${started.kind}`);
    const { reference } = started.session;
    const result = await post(
      payments.webhook("payment.succeeded", reference, { chargeToken: `card-${reference}` }),
    );
    if (result.kind !== "processed") throw new Error(`payment not processed: ${result.kind}`);
    return reference;
  }

  return {
    database,
    clock,
    payments,
    youcanpay,
    storage,
    email,
    billing,
    children,
    commerce,
    accountId,
    post,
    goPro: async (period = "monthly") => pay(await commerce.buyPro(accountId, period, OPTIONS)),
    buyPack: async () => pay(await commerce.buyCreditPack(accountId, "pack-5", OPTIONS)),
    answerCharge(type) {
      const charge = payments.charges.at(-1);
      if (!charge) throw new Error("no renewal charge sent");
      return post(payments.webhook(type, charge.reference));
    },
  };
}
