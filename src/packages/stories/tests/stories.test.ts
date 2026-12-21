import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createConsents } from "../../consents/index";
import { createNotifications } from "../../notifications/index";
import { createWorld, PARENT_EMAIL, START, type World } from "./setup";

describe("stories: a Story from a prompt", () => {
  let world: World;

  beforeEach(async () => {
    world = await createWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a Parent creates a Story from a prompt and reads it once generated", async () => {
    const { stories, accountId } = world;

    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error(`not created: ${created.kind}`);
    expect((await stories.get(accountId, created.storyId))?.status).toBe("queued");

    await stories.generate(created.storyId);

    const story = await stories.get(accountId, created.storyId);
    expect(story).toMatchObject({
      status: "ready",
      title: "Adam and the Sea Turtle",
      language: "en",
      readingLevel: "6-8",
      starring: ["Adam"],
    });
    expect(story?.pageCount).toBe(8);
    expect(story?.pages.map((page) => page.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(story?.pages[0]?.text).toBe("Page 1 text.");
    expect(await stories.pageImage(accountId, created.storyId, 1)).toMatchObject({
      type: "image/png",
    });
  });

  it("shows the Credit cost before confirming and debits it on confirm", async () => {
    const { stories, accountId } = world;
    expect(await stories.quote(accountId, "short")).toEqual({
      cost: 1,
      balance: { plan: 2, pack: 0, total: 2 },
      enough: true,
    });

    const created = await stories.create(accountId, world.input());

    expect(created).toMatchObject({ kind: "created", balance: { total: 1 } });
    expect(await world.billing.balance(accountId)).toEqual({ plan: 1, pack: 0, total: 1 });
  });

  it("without enough Credits, the Story is refused and nothing is debited", async () => {
    const { stories, accountId } = world;
    await stories.create(accountId, world.input({ length: "medium" }));

    expect(await stories.quote(accountId, "short")).toMatchObject({ cost: 1, enough: false });
    expect(await stories.create(accountId, world.input())).toEqual({
      kind: "insufficient-credits",
      cost: 1,
      balance: { plan: 0, pack: 0, total: 0 },
    });
    expect(await stories.list(accountId)).toHaveLength(1);
  });

  it("records the transfer-abroad consent per uploaded photo, with its time", async () => {
    const { stories, accountId, database, clock } = world;
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");

    const consents = await createConsents({ db: database.db, clock }).list(accountId);
    expect(consents).toEqual([
      {
        id: expect.any(String),
        type: "transfer-abroad",
        createdAt: START,
        details: {
          provider: "OpenAI (through OpenRouter)",
          country: "United States",
          purpose: "avatar",
          storyId: created.storyId,
          childProfileId: world.adamId,
          firstName: "Adam",
        },
      },
    ]);
  });

  it("refuses a Story without the transfer consent, a photo, a prompt or a starrable child", async () => {
    const { stories, accountId } = world;
    expect(await stories.create(accountId, world.input({ transferConsent: false }))).toEqual({
      kind: "invalid",
      field: "consent",
    });
    expect(await stories.create(accountId, world.input({ photos: {} }))).toEqual({
      kind: "invalid",
      field: "photos",
    });
    const notAnImage = { [world.adamId]: new TextEncoder().encode("hello") };
    expect(await stories.create(accountId, world.input({ photos: notAnImage }))).toEqual({
      kind: "invalid",
      field: "photos",
    });
    expect(
      await stories.create(accountId, world.input({ start: { mode: "prompt", prompt: "  " } })),
    ).toEqual({
      kind: "invalid",
      field: "prompt",
    });
    expect(await stories.create(accountId, world.input({ childIds: ["someone-else"] }))).toEqual({
      kind: "invalid",
      field: "children",
    });
    expect(await world.billing.balance(accountId)).toMatchObject({ total: 2 });
    expect(world.storage.keys()).toEqual([]);
  });

  it("derives the Avatar from the photo, then deletes the photo before writing the text", async () => {
    const { stories, accountId, storage, ai } = world;
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");
    const photoKeys = storage.keys();
    expect(photoKeys).toHaveLength(1);

    await stories.generate(created.storyId);

    const [avatarCall, textCall, firstPage] = ai.calls;
    expect(avatarCall?.step).toBe("image");
    expect(textCall?.step).toBe("text");
    expect(storage.deleted).toEqual(photoKeys);
    expect(storage.keys().some((key) => photoKeys.includes(key))).toBe(false);
    // Every page is drawn with the Avatar as reference, never the photo, and without any text.
    if (firstPage?.step !== "image") throw new Error("expected a page illustration");
    expect(firstPage.request.references).toHaveLength(1);
    expect(firstPage.request.references[0]).not.toBe(
      avatarCall?.step === "image" ? avatarCall.request.references[0] : "",
    );
    expect(firstPage.request.prompt).toContain("watercolor");
    expect(firstPage.request.prompt).toContain("Do not draw any text");
  });

  it("generates the text under the system prompt, in the chosen language, tone and reading level", async () => {
    const { stories, accountId, ai } = world;
    const created = await stories.create(
      accountId,
      world.input({ language: "ar", tone: "bedtime", readingLevel: "3-5" }),
    );
    if (created.kind !== "created") throw new Error("not created");

    await stories.generate(created.storyId);

    const text = ai.calls.find((call) => call.step === "text");
    if (text?.step !== "text") throw new Error("no text call");
    expect(text.request.system).toContain("child");
    expect(text.request.prompt).toContain("Arabic");
    expect(text.request.prompt).toContain("bedtime");
    expect(text.request.prompt).toContain("ages 3 to 5");
    expect(text.request.prompt).toContain("Adam, 6 years old");
    expect(text.request.prompt).toContain("Adam befriends a sea turtle");
  });

  it("shows pages as they finish: written pages first, illustrations one by one", async () => {
    const { stories, accountId } = world;
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");
    const seen: { status?: string; pages: number; illustrated: number }[] = [];
    const snapshots = world.onAiCall(async () => {
      const story = await stories.get(accountId, created.storyId);
      seen.push({
        status: story?.status,
        pages: story?.pages.length ?? 0,
        illustrated: story?.pages.filter((page) => page.illustrated).length ?? 0,
      });
    });

    await stories.generate(created.storyId);
    snapshots.stop();

    // Avatar call, text call, then 8 page illustrations.
    expect(seen.map((s) => s.status)).toEqual(Array(10).fill("generating"));
    expect(seen.map((s) => s.illustrated)).toEqual([0, 0, 0, 1, 2, 3, 4, 5, 6, 7]);
    expect(seen.map((s) => s.pages)).toEqual([0, 0, 8, 8, 8, 8, 8, 8, 8, 8]);
  });

  it("retries a failing AI call and still finishes the Story", async () => {
    const { stories, accountId, ai } = world;
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");
    ai.failAt("image", 3);
    ai.failAt("text", 1);

    await stories.generate(created.storyId);

    expect((await stories.get(accountId, created.storyId))?.status).toBe("ready");
    expect(await world.billing.balance(accountId)).toMatchObject({ total: 1 });
  });

  it("fails after the retries, refunds the Credits and tells the Parent", async () => {
    const { stories, accountId, ai, email, database, clock } = world;
    const created = await stories.create(accountId, world.input({ length: "medium" }));
    if (created.kind !== "created") throw new Error("not created");
    expect(await world.billing.balance(accountId)).toMatchObject({ total: 0 });
    for (const nth of [1, 2, 3]) ai.failAt("text", nth);

    await stories.generate(created.storyId);

    expect((await stories.get(accountId, created.storyId))?.status).toBe("failed");
    expect(await world.billing.balance(accountId)).toEqual({ plan: 2, pack: 0, total: 2 });
    expect(world.storage.keys().filter((key) => key.includes("/photos/"))).toEqual([]);
    expect(email.sentTo(PARENT_EMAIL).map((message) => message.subject)).toEqual([
      "We couldn't finish your Story",
    ]);
    const notifications = createNotifications({ db: database.db, clock });
    expect((await notifications.unread(accountId)).map((n) => n.kind)).toEqual(["story-failed"]);

    // Running it again does nothing more: no second refund.
    await stories.generate(created.storyId);
    expect(await world.billing.balance(accountId)).toMatchObject({ total: 2 });
  });

  it("notifies the Parent by email and in the app when the Story is ready", async () => {
    const { stories, accountId, email, database, clock } = world;
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");

    await stories.generate(created.storyId);

    const [message] = email.sentTo(PARENT_EMAIL);
    expect(message?.subject).toBe("Your Story “Adam and the Sea Turtle” is ready");
    expect(message?.text).toContain(`https://stories.test/stories/${created.storyId}`);
    const notifications = createNotifications({ db: database.db, clock });
    expect(await notifications.unread(accountId)).toEqual([
      { id: expect.any(String), kind: "story-ready", storyId: created.storyId, createdAt: START },
    ]);
    await notifications.markAllRead(accountId);
    expect(await notifications.unread(accountId)).toEqual([]);
  });

  it("records the AI cost of each generation in USD", async () => {
    const { stories, accountId } = world;
    world.setAiCost(0.05);
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");

    await stories.generate(created.storyId);

    // 1 Avatar + 1 text + 8 pages, each reporting $0.05.
    expect((await stories.get(accountId, created.storyId))?.costUsd).toBeCloseTo(0.5);
  });

  it("lets at most two Stories be in progress at once", async () => {
    const { stories, accountId, billing } = world;
    await billing.grantPackCredits(accountId, 10, "gift");
    await stories.create(accountId, world.input());
    await stories.create(accountId, world.input());

    expect(await stories.create(accountId, world.input())).toEqual({
      kind: "too-many-in-progress",
      limit: 2,
    });
  });

  it("a Story is only ever shown to its own Parent", async () => {
    const { stories, accountId } = world;
    const created = await stories.create(accountId, world.input());
    if (created.kind !== "created") throw new Error("not created");
    await stories.generate(created.storyId);

    expect(await stories.get("someone-else", created.storyId)).toBeNull();
    expect(await stories.pageImage("someone-else", created.storyId, 1)).toBeNull();
    expect(await stories.list("someone-else")).toEqual([]);
  });
});
