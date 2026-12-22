import { createFakeAi } from "../../ai/testing";
import { type Billing, createBilling } from "../../billing/index";
import { createChildren } from "../../children/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail } from "../../email/testing";
import { createFakePdf, type FakePdf } from "../../pdf/testing";
import { createFakeSpeech, type FakeSpeech } from "../../speech/testing";
import { createFakeStorage, type FakeStorage } from "../../storage/testing";
import { createStories, type Stories, type StoryLanguage } from "../../stories/index";
import { createRendering, type Rendering } from "../index";

const PHOTO = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

export const PRO = { cleanPdf: true, narration: true } as const;

let pageText = "Adam swims with the turtle.";

const storyJson = () =>
  JSON.stringify({
    title: "Adam & the Sea <Turtle>",
    pages: Array.from({ length: 8 }, (_, index) => ({
      text: `${pageText} (${index + 1})`,
      illustration: `Scene ${index + 1}.`,
    })),
  });

export interface RenderingWorld {
  database: TestDatabase;
  clock: FakeClock;
  billing: Billing;
  storage: FakeStorage;
  pdf: FakePdf;
  speech: FakeSpeech;
  stories: Stories;
  rendering: Rendering;
  /** A new Free Parent with Adam and some Pack Credits. */
  parent(): Promise<{ id: string; adamId: string }>;
  /** A ready Story of this Parent, its pages saying `text`. */
  story(
    parent: { id: string; adamId: string },
    language?: StoryLanguage,
    text?: string,
  ): Promise<string>;
}

export async function createRenderingWorld(): Promise<RenderingWorld> {
  const database = await createTestDatabase();
  const { db } = database;
  const clock = createFakeClock(new Date("2026-10-01T09:00:00Z"));
  const storage = createFakeStorage();
  const billing = createBilling({ db, clock });
  const children = createChildren({ db, clock, billing });
  const options = { text: "" };
  Object.defineProperty(options, "text", { get: storyJson });
  const stories = createStories({
    db,
    clock,
    billing,
    children,
    ai: createFakeAi(options),
    storage,
    email: createFakeEmail(),
    appUrl: "https://stories.test",
  });
  const pdf = createFakePdf();
  const speech = createFakeSpeech({ costUsd: 0.002 });
  const rendering = createRendering({ db, clock, billing, storage, pdf, speech, stories });
  return {
    database,
    clock,
    billing,
    storage,
    pdf,
    speech,
    stories,
    rendering,
    async parent() {
      const id = crypto.randomUUID();
      await db.insert(authUser).values({ id, name: "Amina", email: `${id}@example.com` });
      await billing.enroll(id);
      await billing.grantPackCredits(id, 10, "tests");
      const adam = await children.create(id, {
        firstName: "Adam",
        birthDate: "2020-04-12",
        preferences: "",
      });
      if (adam.kind !== "created") throw new Error("Adam not created");
      return { id, adamId: adam.profile.id };
    },
    async story(parent, language = "en", text = "Adam swims with the turtle.") {
      pageText = text;
      const created = await stories.create(parent.id, {
        start: { mode: "prompt", prompt: "Adam befriends a sea turtle." },
        childIds: [parent.adamId],
        photos: { [parent.adamId]: PHOTO },
        transferConsent: true,
        length: "short",
        illustrationStyle: "watercolor",
        tone: "adventure",
        language,
      });
      if (created.kind !== "created") throw new Error(`not created: ${created.kind}`);
      await stories.generate(created.storyId);
      return created.storyId;
    },
  };
}
