import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWorld, PARENT_EMAIL, type World } from "./setup";

describe("stories: the generation runner", () => {
  let world: World;

  beforeEach(async () => {
    world = await createWorld();
  });

  afterEach(async () => {
    await world.database.close();
  });

  async function createStory(): Promise<string> {
    const created = await world.stories.create(world.accountId, world.input());
    if (created.kind !== "created") throw new Error(`not created: ${created.kind}`);
    return created.storyId;
  }

  it("a crashed runner's Story is listed as unfinished and resumes where it stopped", async () => {
    const storyId = await createStory();
    let imageCalls = 0;
    const crash = world.onAiCall(async (call) => {
      if (call.step === "image") imageCalls += 1;
      // The third page illustration never comes back: the runner is gone.
      if (imageCalls === 4) await new Promise(() => {});
    });
    void world.stories.generate(storyId);
    await vi.waitFor(() => expect(imageCalls).toBe(4));
    crash.stop();

    expect(await world.stories.unfinished()).toEqual([storyId]);
    // While the lease holds, a second runner leaves the Story alone.
    await world.stories.generate(storyId);
    expect((await world.stories.get(world.accountId, storyId))?.status).toBe("generating");

    world.clock.advance({ minutes: 16 });
    const callsBefore = world.ai.calls.length;
    await world.stories.generate(storyId);

    const resumed = world.ai.calls.slice(callsBefore);
    // No new Avatar and no new text: only the 6 pages not yet illustrated.
    expect(resumed.map((call) => call.step)).toEqual(Array(6).fill("image"));
    expect((await world.stories.get(world.accountId, storyId))?.status).toBe("ready");
    expect(await world.stories.unfinished()).toEqual([]);
    expect(world.email.sentTo(PARENT_EMAIL)).toHaveLength(1);
  });

  it("a runner that lost its lease stops without notifying or refunding", async () => {
    const storyId = await createStory();
    let imageCalls = 0;
    let tookOver = false;
    world.onAiCall(async (call) => {
      if (call.step === "image") imageCalls += 1;
      if (imageCalls === 3 && !tookOver) {
        tookOver = true;
        // The first runner stalls past its lease; a second runner takes over and finishes.
        world.clock.advance({ minutes: 16 });
        await world.stories.generate(storyId);
      }
    });

    await world.stories.generate(storyId);

    expect((await world.stories.get(world.accountId, storyId))?.status).toBe("ready");
    expect(world.email.sentTo(PARENT_EMAIL)).toHaveLength(1);
    expect(await world.billing.balance(world.accountId)).toMatchObject({ total: 1 });
  });

  it("records the cost of an answer it then rejects", async () => {
    world.setAiCost(0.01);
    world.setAiText("not a story");
    const storyId = await createStory();

    await world.stories.generate(storyId);

    const story = await world.stories.get(world.accountId, storyId);
    expect(story?.status).toBe("failed");
    // 1 Avatar + 3 rejected text answers.
    expect(story?.costUsd).toBeCloseTo(0.04);
  });

  it("refuses a length the Plan doesn't allow and options outside the lists", async () => {
    const { stories, accountId, billing } = world;
    await billing.setOverride(accountId, { storyLengths: ["short"] }, "test");

    expect(await stories.create(accountId, world.input({ length: "long" }))).toEqual({
      kind: "invalid",
      field: "length",
    });
    expect(await stories.create(accountId, world.input({ tone: "horror" }))).toEqual({
      kind: "invalid",
      field: "options",
    });
    expect(await stories.choices(accountId)).toMatchObject({
      starrable: [{ id: world.adamId, firstName: "Adam" }],
      lengths: [{ length: "short", cost: 1 }],
      balance: { plan: 2, pack: 0, total: 2 },
      hd: false,
    });
  });
});
