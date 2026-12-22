import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPlans } from "../../billing/index";
import { FAKE_AUDIO } from "../../speech/testing";
import { NARRATION_ATTEMPTS } from "../index";
import { createRenderingWorld, PRO, type RenderingWorld } from "./world";

describe("rendering: narration on Pro", () => {
  let world: RenderingWorld;
  let parent: { id: string; adamId: string };
  let storyId: string;

  beforeEach(async () => {
    world = await createRenderingWorld();
    parent = await world.parent();
    await world.billing.setOverride(parent.id, PRO, "Pro");
    storyId = await world.story(parent, "ar", "سبح آدم.");
  });

  afterEach(async () => {
    await world.database.close();
  });

  it("a Pro Parent adds narration, is charged its Credits, and plays every page", async () => {
    const before = await world.billing.balance(parent.id);
    expect(await world.rendering.narration(parent.id, storyId)).toMatchObject({
      status: null,
      credits: 1,
      allowed: true,
      canAdd: true,
    });

    const added = await world.rendering.addNarration(parent.id, storyId);
    expect(added).toMatchObject({ kind: "queued", balance: { total: before.total - 1 } });
    await world.rendering.narrate(storyId);

    expect(await world.rendering.narration(parent.id, storyId)).toMatchObject({
      status: "ready",
      pagesDone: 8,
      pageCount: 8,
      canAdd: false,
    });
    expect(world.speech.calls).toHaveLength(8);
    expect(world.speech.calls[0]).toEqual({ text: "سبح آدم. (1)", language: "ar" });
    expect(await world.rendering.pageAudio(parent.id, storyId, 3)).toEqual({
      type: "audio/mpeg",
      bytes: FAKE_AUDIO,
    });
  });

  it("a Free Parent can't add narration and is charged nothing", async () => {
    const free = await world.parent();
    const freeStory = await world.story(free);
    const before = await world.billing.balance(free.id);

    expect(await world.rendering.narration(free.id, freeStory)).toMatchObject({
      allowed: false,
      canAdd: false,
    });
    expect(await world.rendering.addNarration(free.id, freeStory)).toEqual({
      kind: "not-allowed",
    });
    expect(await world.billing.balance(free.id)).toEqual(before);
  });

  it("the cost is the admin-set Credit price, refused when the balance is short", async () => {
    const poor = await world.parent();
    await world.billing.setOverride(poor.id, PRO, "Pro");
    const poorStory = await world.story(poor);
    const { total } = await world.billing.balance(poor.id);
    await world.billing.spend(poor.id, total, "spent elsewhere");

    expect(await world.rendering.narration(poor.id, poorStory)).toMatchObject({ canAdd: false });
    expect(await world.rendering.addNarration(poor.id, poorStory)).toMatchObject({
      kind: "insufficient-credits",
      cost: 1,
    });
  });

  it("a Story is narrated once", async () => {
    await world.rendering.addNarration(parent.id, storyId);
    expect(await world.rendering.addNarration(parent.id, storyId)).toEqual({
      kind: "already-narrated",
    });
  });

  it("each page is retried; on final failure the Credits come back and it can be tried again", async () => {
    const before = await world.billing.balance(parent.id);
    await world.rendering.addNarration(parent.id, storyId);
    // Page 1 succeeds, then page 2 fails every attempt.
    for (let call = 2; call <= 1 + NARRATION_ATTEMPTS; call += 1) world.speech.failAt(call);

    await world.rendering.narrate(storyId);

    expect(await world.rendering.narration(parent.id, storyId)).toMatchObject({
      status: "failed",
      canAdd: true,
    });
    expect(await world.billing.balance(parent.id)).toEqual(before);
    expect(await world.rendering.pageAudio(parent.id, storyId, 1)).toBeNull();

    await world.rendering.addNarration(parent.id, storyId);
    await world.rendering.narrate(storyId);
    expect(await world.rendering.narration(parent.id, storyId)).toMatchObject({
      status: "ready",
    });
  });

  it("a run that stopped mid-way is resumed by the sweep after the pages already read", async () => {
    await world.rendering.addNarration(parent.id, storyId);
    // The first runner dies while reading page 3: its call never answers.
    world.speech.beforeCall = async (request) => {
      if (request.text.endsWith("(3)")) await new Promise(() => {});
    };
    void world.rendering.narrate(storyId);
    await vi.waitFor(() => expect(world.speech.calls).toHaveLength(3));
    world.speech.beforeCall = undefined;
    // Pages already recorded play at once.
    expect(await world.rendering.pageAudio(parent.id, storyId, 2)).not.toBeNull();

    // Still leased: the sweep leaves it alone, then takes it over once the lease runs out.
    await world.rendering.narrate(storyId);
    expect(world.speech.calls).toHaveLength(3);
    world.clock.advance({ minutes: 11 });
    expect(await world.rendering.unfinishedNarrations()).toEqual([storyId]);
    await world.rendering.narrate(storyId);

    expect(world.speech.calls.map((call) => call.text.slice(-3))).toEqual([
      "(1)",
      "(2)",
      "(3)",
      "(3)",
      "(4)",
      "(5)",
      "(6)",
      "(7)",
      "(8)",
    ]);
    expect(await world.rendering.unfinishedNarrations()).toEqual([]);
    expect(await world.rendering.narration(parent.id, storyId)).toMatchObject({
      status: "ready",
      pagesDone: 8,
    });
  });

  it("another Parent never hears it, and it goes with the Story", async () => {
    await world.rendering.addNarration(parent.id, storyId);
    await world.rendering.narrate(storyId);
    const other = await world.parent();
    expect(await world.rendering.pageAudio(other.id, storyId, 1)).toBeNull();
    expect(await world.rendering.narration(other.id, storyId)).toBeNull();
    expect(await world.rendering.addNarration(other.id, storyId)).toEqual({ kind: "not-found" });

    await world.stories.remove(parent.id, storyId);

    expect(world.storage.keys().filter((key) => key.includes(storyId))).toEqual([]);
    expect(await world.rendering.unfinishedNarrations()).toEqual([]);
  });

  it("deleting the Story while it is being narrated leaves no audio behind", async () => {
    await world.rendering.addNarration(parent.id, storyId);
    world.speech.beforeCall = async (request) => {
      // The Parent deletes the Story while page 2 is being read.
      if (request.text.endsWith("(2)")) await world.stories.remove(parent.id, storyId);
    };

    await world.rendering.narrate(storyId);

    expect(world.storage.keys().filter((key) => key.includes(storyId))).toEqual([]);
  });

  it("a failed narration shows the Credits it refunded, and a retry costs the price now", async () => {
    await world.rendering.addNarration(parent.id, storyId);
    for (let call = 1; call <= NARRATION_ATTEMPTS; call += 1) world.speech.failAt(call);
    await world.rendering.narrate(storyId);
    await createPlans({ db: world.database.db, clock: world.clock }).setCreditCost("narration", 2);

    expect(await world.rendering.narration(parent.id, storyId)).toMatchObject({
      status: "failed",
      credits: 1,
      price: 2,
    });
    expect(await world.rendering.addNarration(parent.id, storyId)).toMatchObject({
      kind: "queued",
    });
  });

  it("says which PDF the Plan gives", async () => {
    expect(await world.rendering.pdfVariant(parent.id)).toBe("clean");
    const free = await world.parent();
    expect(await world.rendering.pdfVariant(free.id)).toBe("watermarked");
  });
});
