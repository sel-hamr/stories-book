// Development seeding: a test Parent's Public Stories, made with the local mock AI (no network, no
// cost) and published with Pseudonyms. Never in production: the mock AI refuses it.
import { aiFromEnv } from "../../ai/index";
import { createBilling } from "../../billing/index";
import { createChildren } from "../../children/index";
import { systemClock } from "../../clock/index";
import type { Database } from "../../db/index";
import type { Storage } from "../../storage/index";
import { createStories, type StoryLanguage } from "../../stories/index";
import { createLibrary } from "./library";

/** A plain JPEG header: the mock AI never looks at the photo. */
const PHOTO = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

interface SeedStory {
  theme: string;
  tone: string;
  language: StoryLanguage;
  /** The cast by first name. */
  cast: string[];
  title: string;
  /** One line per page; `{0}`, `{1}` stand for the cast. */
  lines: string[];
  /** More Chapters, each a title and its lines. */
  chapters?: { title: string; lines: string[] }[];
}

const SEED_STORIES: readonly SeedStory[] = [
  {
    theme: "space",
    tone: "adventure",
    language: "en",
    cast: ["Sara"],
    title: "{0} and the Lost Comet",
    lines: [
      "{0} looked up and saw a comet blinking like a lost lantern.",
      "She built a rocket from a cardboard box and her brave old scarf.",
      "Up she went, past the clouds, past the Moon's sleepy face.",
      "The comet was crying: it had lost its way home.",
      "{0} unrolled her map of the stars and traced a path.",
      "Together they flew between planets shaped like marbles.",
      "At last they found the comet's family, glowing and glad.",
      "{0} came home for breakfast, a little stardust on her nose.",
    ],
    chapters: [
      {
        title: "{0} and the Comet's Gift",
        lines: [
          "One night the comet came back, tapping at {0}'s window.",
          "It had a gift: a seed that grew silver leaves.",
          "{0} planted it on the balcony and watered it with moonlight.",
          "By morning a tiny star-tree hummed a song.",
          "Birds came to listen, and so did the neighbours.",
          "{0} shared one silver leaf with everyone on the street.",
          "The comet winked from far away, proud of its friend.",
          "And the star-tree hummed {0} to sleep.",
        ],
      },
    ],
  },
  {
    theme: "ocean",
    tone: "funny",
    language: "fr",
    cast: ["Sara", "Nabil"],
    title: "{0}, {1} et la pieuvre qui chatouillait",
    lines: [
      "{0} et {1} plongent dans la mer turquoise.",
      "Une pieuvre rose les salue de ses huit bras.",
      "« Je chatouille tout le monde », dit-elle en riant.",
      "Même le vieux crabe grognon se met à pouffer.",
      "{1} chatouille la pieuvre à son tour : elle rit à faire des bulles.",
      "Les bulles soulèvent un poisson-lune tout surpris.",
      "{0} organise un grand concours de rires sous l'eau.",
      "Ce soir-là, toute la mer s'endort en souriant.",
    ],
  },
  {
    theme: "forest",
    tone: "bedtime",
    language: "ar",
    cast: ["Nabil"],
    title: "{0} والبومة الحكيمة",
    lines: [
      "في الغابة الهادئة، سمع {0} صوتًا لطيفًا.",
      "كانت بومة حكيمة تجلس على غصن شجرة البلوط.",
      "قالت البومة: «هل تريد أن ترى أسرار الليل؟»",
      "مشى {0} معها بين اليراعات المضيئة.",
      "رأى الأرانب تنام في جحورها الدافئة.",
      "وسمع النهر يغني أغنية هادئة للقمر.",
      "عاد {0} إلى سريره وهو يبتسم.",
      "وقالت البومة: «تصبح على خير يا صديقي».",
    ],
  },
];

const fill = (line: string, cast: readonly string[]) =>
  line.replace(/\{(\d)\}/g, (_, at: string) => cast[Number(at)] ?? "");

/**
 * Gives the Account its Public Stories when it has no Story yet: each is generated with the mock
 * AI (the seed's own text, plain illustrations) and published, every child by a Pseudonym.
 */
export async function seedPublicStories(
  db: Database,
  storage: Storage,
  accountId: string,
): Promise<void> {
  const clock = systemClock;
  const billing = createBilling({ db, clock });
  const children = createChildren({ db, clock, billing });
  const mock = aiFromEnv({
    AI_MODE: "mock",
    AI_MOCK_DELAY_MS: "0",
    NODE_ENV: process.env.NODE_ENV,
  });
  let answer = "";
  const ai = { ...mock, generateText: async () => ({ text: answer, costUsd: 0 }) };
  const stories = createStories({
    db,
    clock,
    billing,
    children,
    ai,
    storage,
    email: { send: async () => {} },
    appUrl: "http://localhost",
  });
  const library = createLibrary({ db, clock, storage, stories, children });
  if ((await stories.list(accountId)).length > 0) return;
  const profiles = await children.list(accountId);
  const idOf = (name: string) => profiles.find((child) => child.firstName === name)?.id ?? "";

  const run = async (created: Awaited<ReturnType<typeof stories.create>>) => {
    if (created.kind !== "created") throw new Error(`Seed Story not created: ${created.kind}`);
    await stories.generate(created.storyId);
    return created.storyId;
  };
  const say = (title: string, lines: string[], cast: string[]) => {
    answer = JSON.stringify({
      title: fill(title, cast),
      pages: lines.map((line, at) => ({ text: fill(line, cast), illustration: `Scene ${at + 1}` })),
    });
  };

  for (const seed of SEED_STORIES) {
    await billing.grantPackCredits(accountId, 10, "dev-seed");
    const childIds = seed.cast.map(idOf);
    say(seed.title, seed.lines, seed.cast);
    let storyId = await run(
      await stories.create(accountId, {
        start: { mode: "theme", theme: seed.theme },
        childIds,
        photos: Object.fromEntries(childIds.map((id) => [id, PHOTO])),
        transferConsent: true,
        length: "short",
        illustrationStyle: "watercolor",
        tone: seed.tone,
        language: seed.language,
      }),
    );
    for (const chapter of seed.chapters ?? []) {
      say(chapter.title, chapter.lines, seed.cast);
      const next = await stories.continue(accountId, storyId, {
        prompt: "What happens next.",
        length: "short",
      });
      if (next.kind !== "created") throw new Error(`Seed Chapter not created: ${next.kind}`);
      storyId = await run(next);
    }
    const seriesId = (await stories.get(accountId, storyId))?.seriesId ?? "";
    const form = await library.publishForm(accountId, seriesId);
    await library.publish(accountId, seriesId, {
      names: (form?.cast ?? []).map((child) => ({
        shownAs: "pseudonym" as const,
        pseudonym: child.suggested,
      })),
      consent: true,
    });
  }
}
