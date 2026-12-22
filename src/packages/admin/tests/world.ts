import { createFakeAi } from "../../ai/testing";
import {
  type Billing,
  createBilling,
  createSubscriptions,
  type Subscriptions,
} from "../../billing/index";
import { type Children, createChildren } from "../../children/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import type { AdminIdentity } from "../../identity/accounts";
import { createFakePayments } from "../../payments/testing";
import { createFakeStorage, type FakeStorage } from "../../storage/testing";
import { createStories, type Stories } from "../../stories/index";
import { type Admin, createAdmin } from "../index";

export const START = new Date("2026-05-10T12:00:00Z");
/** A JPEG photo, as a Parent uploads. */
export const PHOTO = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

export function storyJson(pages = 8): string {
  return JSON.stringify({
    title: "Adam and the Moon",
    pages: Array.from({ length: pages }, (_, index) => ({
      text: `Page ${index + 1}.`,
      illustration: `Scene ${index + 1}.`,
    })),
  });
}

export interface AdminWorld {
  database: TestDatabase;
  clock: FakeClock;
  email: FakeEmail;
  storage: FakeStorage;
  billing: Billing;
  subscriptions: Subscriptions;
  children: Children;
  stories: Stories;
  admin: Admin;
  /** The Admin acting in the tests. */
  sara: AdminIdentity;
  /** Adds an enrolled Account and returns its id. */
  parent(name: string): Promise<string>;
  /**
   * A finished Story of the Parent, starring their first child (created with a photo). `fail`
   * makes generation fail; `crashBeforeRefund` also loses its automatic refund, as a crash would.
   */
  story(
    accountId: string,
    options?: { fail?: boolean; crashBeforeRefund?: boolean },
  ): Promise<string>;
}

export async function createAdminWorld(): Promise<AdminWorld> {
  const database = await createTestDatabase();
  const { db } = database;
  const clock = createFakeClock(START);
  const email = createFakeEmail();
  const storage = createFakeStorage();
  const billing = createBilling({ db, clock });
  const subscriptions = createSubscriptions({ db, clock });
  const children = createChildren({ db, clock, billing });
  const ai = createFakeAi({ text: storyJson(), costUsd: 0.25 });
  const stories = createStories({
    db,
    clock,
    billing,
    children,
    ai,
    storage,
    email,
    appUrl: "https://app.test",
  });
  const payments = createFakePayments({ webhookSecret: "whsec" });
  const admin = createAdmin({ db, clock, email, storage, payments, appUrl: "https://app.test" });

  async function parent(name: string) {
    const id = crypto.randomUUID();
    await db
      .insert(authUser)
      .values({ id, name, email: `${name.toLowerCase()}@example.com`, createdAt: clock.now() });
    await billing.enroll(id);
    return id;
  }

  const saraId = await parent("Sara");
  const failing = createFakeAi({ text: "not json", costUsd: 0.1 });
  const failingStories = (crash: boolean) =>
    createStories({
      db,
      clock,
      // The runner dies right before the refund: the Story is failed, its Credits still spent.
      billing: crash
        ? {
            ...billing,
            refund: async () => {
              throw new Error("crashed");
            },
          }
        : billing,
      children,
      ai: failing,
      storage,
      email,
      appUrl: "https://app.test",
    });

  return {
    database,
    clock,
    email,
    storage,
    billing,
    subscriptions,
    children,
    stories,
    admin,
    sara: { id: saraId, name: "Sara", email: "sara@example.com" },
    parent,
    async story(accountId, options = {}) {
      const existing = await children.list(accountId);
      const child =
        existing[0] ??
        (await (async () => {
          const created = await children.create(accountId, {
            firstName: "Adam",
            birthDate: "2020-04-12",
            preferences: "",
          });
          if (created.kind !== "created") throw new Error("child not created");
          return created.profile;
        })());
      const fails = options.fail === true || options.crashBeforeRefund === true;
      const service = fails ? failingStories(options.crashBeforeRefund === true) : stories;
      const created = await service.create(accountId, {
        start: { mode: "prompt", prompt: "Adam visits the Moon." },
        childIds: [child.id],
        photos: { [child.id]: PHOTO },
        transferConsent: true,
        length: "short",
        illustrationStyle: "watercolor",
        tone: "adventure",
        language: "en",
      });
      if (created.kind !== "created") throw new Error(`not created: ${created.kind}`);
      await service.generate(created.storyId).catch((error: unknown) => {
        if (!options.crashBeforeRefund) throw error;
      });
      return created.storyId;
    },
  };
}
