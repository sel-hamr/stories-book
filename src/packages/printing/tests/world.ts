import { createFakeAi } from "../../ai/testing";
import { type Billing, createBilling, createPlans, type Plans } from "../../billing/index";
import { createChildren } from "../../children/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import type { PaymentMethod } from "../../payments/index";
import { type Commerce, createCommerce } from "../../payments/index";
import { createFakePayments, type FakePayments } from "../../payments/testing";
import { createFakeStorage } from "../../storage/testing";
import { createStories, type Stories } from "../../stories/index";
import type { MoveResult, OrderChange, OrderInput, Printing } from "../index";

export const PARENT_EMAIL = "amina@example.com";
const PHOTO = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const BANK = { holder: "Stories Book SARL", bank: "Attijariwafa bank", rib: "007 780 00012345" };

export const ADDRESS = {
  recipient: "Amina Alaoui",
  phone: "+212 6 12 34 56 78",
  address: "12 rue des Orangers, Maarif",
  city: "Casablanca",
};

const storyJson = JSON.stringify({
  title: "Adam and the Moon",
  pages: Array.from({ length: 8 }, (_, index) => ({
    text: `Page ${index + 1}.`,
    illustration: `Scene ${index + 1}.`,
  })),
});

export interface PrintingWorld {
  database: TestDatabase;
  clock: FakeClock;
  email: FakeEmail;
  payments: FakePayments;
  billing: Billing;
  plans: Plans;
  stories: Stories;
  commerce: Commerce;
  printing: Printing;
  accountId: string;
  /** A finished Story of Amina's, starring Adam. */
  story(): Promise<string>;
  /** The next Chapter of that Story's Series, finished. */
  nextChapter(storyId: string): Promise<string>;
  /** Orders a book of the Story, `full` by default. Returns the order id. */
  order(storyId: string, overrides?: Partial<OrderInput>): Promise<string>;
  /** Starts the order's online payment and returns its checkout reference. */
  pay(orderId: string, method?: PaymentMethod): Promise<string>;
  /** Posts the card provider's success webhook for a checkout. */
  succeed(reference: string): Promise<void>;
  /** Pays the order by card, start to finish. */
  payByCard(orderId: string): Promise<void>;
  /** Puts Amina on Pro through a paid card checkout. */
  goPro(): Promise<void>;
  /** An Admin's change, with no audit entry (the admin package tests those). */
  move(orderId: string, change: OrderChange): Promise<MoveResult>;
  /** Subjects of the Printed Book emails Amina got, oldest first. */
  subjects(): string[];
}

export async function createPrintingWorld(): Promise<PrintingWorld> {
  const database = await createTestDatabase();
  const { db } = database;
  const clock = createFakeClock(new Date("2026-11-02T10:00:00Z"));
  const email = createFakeEmail();
  const storage = createFakeStorage();
  const billing = createBilling({ db, clock });
  const children = createChildren({ db, clock, billing });
  const appUrl = "https://app.test";
  const ai = createFakeAi({ text: storyJson });
  const stories = createStories({ db, clock, billing, children, ai, storage, email, appUrl });
  const payments = createFakePayments({ webhookSecret: "whsec" });
  const youcanpay = createFakePayments({ webhookSecret: "ycp" });
  const commerce = createCommerce({
    db,
    payments,
    youcanpay,
    bank: BANK,
    storage,
    clock,
    email,
    appUrl,
  });
  const accountId = crypto.randomUUID();
  await db.insert(authUser).values({ id: accountId, name: "Amina", email: PARENT_EMAIL });
  await billing.enroll(accountId);
  await billing.grantPackCredits(accountId, 20, "tests");
  const adam = await children.create(accountId, {
    firstName: "Adam",
    birthDate: "2020-04-12",
    preferences: "",
  });
  if (adam.kind !== "created") throw new Error("Adam not created");
  const options = { returnUrl: "/account", locale: "en" as const };

  async function succeed(reference: string) {
    const { body, headers } = payments.webhook("payment.succeeded", reference);
    const result = await commerce.handleWebhook(
      new Request(`${appUrl}/api/payments/webhook`, { method: "POST", headers, body }),
    );
    if (result.kind !== "processed") throw new Error(`payment not processed: ${result.kind}`);
  }

  async function pay(orderId: string, method: PaymentMethod = "card") {
    const started = await commerce.buyPrintedBook(accountId, orderId, { ...options, method });
    if (started.kind !== "checkout") throw new Error(`no checkout: ${started.kind}`);
    return started.session.reference;
  }

  return {
    database,
    clock,
    email,
    payments,
    billing,
    plans: createPlans({ db, clock }),
    stories,
    commerce,
    printing: commerce.printing,
    accountId,
    async story() {
      const created = await stories.create(accountId, {
        start: { mode: "prompt", prompt: "Adam visits the Moon." },
        childIds: [adam.profile.id],
        photos: { [adam.profile.id]: PHOTO },
        transferConsent: true,
        length: "short",
        illustrationStyle: "watercolor",
        tone: "adventure",
        language: "en",
      });
      if (created.kind !== "created") throw new Error(`not created: ${created.kind}`);
      await stories.generate(created.storyId);
      return created.storyId;
    },
    async nextChapter(storyId) {
      const created = await stories.continue(accountId, storyId, {
        prompt: "Adam comes back home.",
        length: "short",
      });
      if (created.kind !== "created") throw new Error(`not continued: ${created.kind}`);
      await stories.generate(created.storyId);
      return created.storyId;
    },
    async order(storyId, overrides = {}) {
      const ordered = await commerce.printing.order(accountId, {
        storyIds: [storyId],
        payment: "full",
        locale: "en",
        ...ADDRESS,
        ...overrides,
      });
      if (ordered.kind !== "ordered") throw new Error(`not ordered: ${JSON.stringify(ordered)}`);
      return ordered.order.id;
    },
    pay,
    succeed,
    async payByCard(orderId) {
      await succeed(await pay(orderId));
    },
    async goPro() {
      const started = await commerce.buyPro(accountId, "monthly", options);
      if (started.kind !== "checkout") throw new Error(`no Pro checkout: ${started.kind}`);
      await succeed(started.session.reference);
    },
    move: (orderId, change) => commerce.printing.move(orderId, change, async () => {}),
    subjects: () =>
      email
        .sentTo(PARENT_EMAIL)
        .map((message) => message.subject)
        .filter((subject) => subject.includes("Printed Book")),
  };
}
