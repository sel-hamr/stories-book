import { type AiCall, createFakeAi, type FakeAi, type FakeAiOptions } from "../../ai/testing";
import { type Billing, createBilling } from "../../billing/index";
import { type Children, createChildren } from "../../children/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail, type FakeEmail } from "../../email/testing";
import { createFakeStorage, type FakeStorage } from "../../storage/testing";
import { createStories, type Stories, type StoryInput } from "../index";

export const START = new Date("2026-06-01T09:00:00Z");
export const PARENT_EMAIL = "amina@example.com";
/** The photo a Parent uploads: a JPEG, so it differs from the fake AI's PNG images. */
export const PHOTO = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

/** What the text model answers: a title and one page per line of the short length. */
export function storyJson(pages = 8): string {
  return JSON.stringify({
    title: "Adam and the Sea Turtle",
    pages: Array.from({ length: pages }, (_, index) => ({
      text: `Page ${index + 1} text.`,
      illustration: `Scene ${index + 1}.`,
    })),
  });
}

/** The prompt of the first text call. */
export function textOf(calls: readonly AiCall[]): string {
  const call = calls.find((c) => c.step === "text");
  if (call?.step !== "text") throw new Error("no text call");
  return call.request.prompt;
}

/** The image requests, in order. */
export const imagesOf = (calls: readonly AiCall[]) =>
  calls.flatMap((call) => (call.step === "image" ? [call.request] : []));

export interface World {
  database: TestDatabase;
  clock: FakeClock;
  ai: FakeAi;
  storage: FakeStorage;
  email: FakeEmail;
  billing: Billing;
  children: Children;
  stories: Stories;
  accountId: string;
  adamId: string;
  /** Runs before each AI call is answered, until stopped. */
  onAiCall(listener: (call: AiCall) => Promise<void>): { stop(): void };
  /** The USD cost every AI call reports from now on. */
  setAiCost(costUsd: number): void;
  /** What every text call answers from now on. */
  setAiText(text: string): void;
  /** A valid prompt-mode input starring Adam, with his photo and the transfer consent. */
  input(overrides?: Partial<StoryInput>): StoryInput;
  /** Adds a Child Profile and returns its id. */
  addChild(firstName: string, birthDate: string): Promise<string>;
  /** Creates a Story and runs its generation to the end. */
  ready(input?: StoryInput): Promise<string>;
}

export async function createWorld(): Promise<World> {
  const database = await createTestDatabase();
  const { db } = database;
  const clock = createFakeClock(START);
  const aiOptions: FakeAiOptions = { text: storyJson() };
  const ai = createFakeAi(aiOptions);
  const storage = createFakeStorage();
  const email = createFakeEmail();
  const billing = createBilling({ db, clock });
  const children = createChildren({ db, clock, billing });
  const stories = createStories({
    db,
    clock,
    billing,
    children,
    ai,
    storage,
    email,
    appUrl: "https://stories.test",
  });
  const accountId = crypto.randomUUID();
  await db.insert(authUser).values({ id: accountId, name: "Amina", email: PARENT_EMAIL });
  await billing.enroll(accountId);
  const adam = await children.create(accountId, {
    firstName: "Adam",
    birthDate: "2020-04-12",
    preferences: "dinosaurs, the sea",
  });
  if (adam.kind !== "created") throw new Error("Adam not created");
  const adamId = adam.profile.id;
  const input = (overrides: Partial<StoryInput> = {}): StoryInput => ({
    start: { mode: "prompt", prompt: "Adam befriends a sea turtle who lost her way home." },
    childIds: [adamId],
    photos: { [adamId]: PHOTO },
    transferConsent: true,
    length: "short",
    illustrationStyle: "watercolor",
    tone: "adventure",
    language: "en",
    ...overrides,
  });
  return {
    database,
    clock,
    ai,
    storage,
    email,
    billing,
    children,
    stories,
    accountId,
    adamId,
    onAiCall(listener) {
      aiOptions.beforeCall = listener;
      return { stop: () => (aiOptions.beforeCall = undefined) };
    },
    setAiCost(costUsd) {
      aiOptions.costUsd = costUsd;
    },
    setAiText(text) {
      aiOptions.text = text;
    },
    async addChild(firstName, birthDate) {
      const child = await children.create(accountId, { firstName, birthDate, preferences: "" });
      if (child.kind !== "created") throw new Error(`${firstName} not created: ${child.kind}`);
      return child.profile.id;
    },
    async ready(chosen) {
      const created = await stories.create(accountId, chosen ?? input());
      if (created.kind !== "created") throw new Error(`not created: ${JSON.stringify(created)}`);
      await stories.generate(created.storyId);
      return created.storyId;
    },
    input,
  };
}
