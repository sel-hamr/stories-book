import { createFakeAi } from "../../ai/testing";
import { type Billing, createBilling } from "../../billing/index";
import { type Children, createChildren } from "../../children/index";
import { createFakeClock, type FakeClock } from "../../clock/testing";
import { createConsents } from "../../consents/index";
import { authUser } from "../../db/schema";
import { createTestDatabase, type TestDatabase } from "../../db/testing";
import { createFakeEmail } from "../../email/testing";
import { createAccounts } from "../../identity/accounts";
import { createFakeStorage } from "../../storage/testing";
import { createStories, type Stories, type StoryLanguage } from "../../stories/index";
import { createLibrary, type Library, type NameChoice } from "../index";
import { createModeration, type Moderation } from "../moderation";

export const START = new Date("2026-09-01T09:00:00Z");
export const PHOTO = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

/** The text model's answer: every page names the cast, so substitution shows on each. */
let pagesSay = "Adam and the Moon";
const storyJson = () =>
  JSON.stringify({
    title: pagesSay,
    pages: Array.from({ length: 8 }, (_, index) => ({
      text: `Page ${index + 1}: ${pagesSay}.`,
      illustration: `Scene ${index + 1}.`,
    })),
  });

export interface Parent {
  id: string;
  /** Child Profile ids by first name. */
  children: Record<string, string>;
}

export interface LibraryWorld {
  database: TestDatabase;
  clock: FakeClock;
  billing: Billing;
  children: Children;
  stories: Stories;
  library: Library;
  moderation: Moderation;
  ai: ReturnType<typeof createFakeAi>;
  consents(accountId: string): ReturnType<ReturnType<typeof createConsents>["list"]>;
  parent(name: string, children: string[]): Promise<Parent>;
  /** A ready Story starring these children, whose text says `text` on every page. */
  story(
    parent: Parent,
    names: string[],
    text: string,
    language?: StoryLanguage,
    secondaryCharacters?: string[],
  ): Promise<string>;
  /** The next ready Chapter of the Series this Story ends. */
  chapter(parent: Parent, storyId: string, text: string, add?: string[]): Promise<string>;
  seriesOf(parent: Parent, storyId: string): Promise<string>;
  /** Publishes with Pseudonyms by default, consent given. */
  publish(parent: Parent, seriesId: string, names?: NameChoice[]): Promise<void>;
  ban(accountId: string): Promise<void>;
}

export async function createLibraryWorld(): Promise<LibraryWorld> {
  const database = await createTestDatabase();
  const { db } = database;
  const clock = createFakeClock(START);
  const storage = createFakeStorage();
  const billing = createBilling({ db, clock });
  const children = createChildren({ db, clock, billing });
  const options = { text: "" };
  const ai = createFakeAi(options);
  Object.defineProperty(options, "text", { get: storyJson });
  const stories = createStories({
    db,
    clock,
    billing,
    children,
    ai,
    storage,
    email: createFakeEmail(),
    appUrl: "https://stories.test",
  });
  const library = createLibrary({ db, clock, storage, stories, children });
  const moderation = createModeration({ db, clock });

  async function ready(created: Awaited<ReturnType<Stories["create"]>>) {
    if (created.kind !== "created") throw new Error(`not created: ${JSON.stringify(created)}`);
    await stories.generate(created.storyId);
    clock.advance({ minutes: 1 });
    return created.storyId;
  }

  return {
    database,
    clock,
    billing,
    children,
    stories,
    library,
    moderation,
    ai,
    consents: (accountId) => createConsents({ db, clock }).list(accountId),

    async parent(name, names) {
      const id = crypto.randomUUID();
      await db.insert(authUser).values({ id, name, email: `${name.toLowerCase()}@example.com` });
      await billing.enroll(id);
      // Pro's cap: up to 4 children may star.
      await billing.setOverride(id, { childProfileCap: 4 }, "tests");
      await billing.grantPackCredits(id, 100, "tests");
      const ids: Record<string, string> = {};
      for (const [index, firstName] of names.entries()) {
        const created = await children.create(id, {
          firstName,
          birthDate: `201${index + 5}-03-0${index + 1}`,
          preferences: "",
        });
        if (created.kind !== "created") throw new Error(`${firstName} not created`);
        ids[firstName] = created.profile.id;
      }
      return { id, children: ids };
    },

    async story(parent, names, text, language = "en", secondaryCharacters = []) {
      pagesSay = text;
      const childIds = names.map((name) => parent.children[name] as string);
      return ready(
        await stories.create(parent.id, {
          start: { mode: "prompt", prompt: "A trip to the Moon." },
          childIds,
          photos: Object.fromEntries(childIds.map((id) => [id, PHOTO])),
          transferConsent: true,
          length: "short",
          illustrationStyle: "watercolor",
          tone: "adventure",
          language,
          secondaryCharacters,
        }),
      );
    },

    async chapter(parent, storyId, text, add = []) {
      pagesSay = text;
      const addChildIds = add.map((name) => parent.children[name] as string);
      return ready(
        (await stories.continue(parent.id, storyId, {
          prompt: "What happens next.",
          length: "short",
          addChildIds,
          photos: Object.fromEntries(addChildIds.map((id) => [id, PHOTO])),
          transferConsent: true,
        })) as Awaited<ReturnType<Stories["create"]>>,
      );
    },

    async seriesOf(parent, storyId) {
      const story = await stories.get(parent.id, storyId);
      if (!story) throw new Error("no Story");
      return story.seriesId;
    },

    async publish(parent, seriesId, names) {
      const form = await library.publishForm(parent.id, seriesId);
      if (!form) throw new Error("no publish form");
      const result = await library.publish(parent.id, seriesId, {
        names:
          names ??
          form.cast.map((child) => ({ shownAs: "pseudonym" as const, pseudonym: child.suggested })),
        consent: true,
      });
      if (result.kind !== "published") throw new Error(`not published: ${result.kind}`);
    },

    async ban(accountId) {
      await createAccounts({ db }).setBanned(accountId, true);
    },
  };
}
