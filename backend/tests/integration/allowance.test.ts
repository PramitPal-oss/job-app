import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AiBusyError } from "../../src/modules/ai/ai.errors";
import { Client, createHarness, profileBody, type Harness } from "../helpers";

let h: Harness;
let cooled: Harness;
beforeAll(async () => {
  h = await createHarness({ AI_SUMMARY_DAILY_LIMIT: "2" });
  cooled = await createHarness({ AI_COOLDOWN_SECONDS: "30" });
});
afterAll(async () => Promise.all([h?.close(), cooled?.close()]));

async function withProfile(harness: Harness) {
  const client = new Client(harness);
  await client.signIn();
  await client.put("/profile", profileBody).expect(200);
  harness.ai.respond = () => ({ options: ["A developer."] });
  return client;
}
const summary = (c: Client) => c.post("/profile/summary/ai");
const status = async (c: Client) => (await c.get("/ai/limits").expect(200)).body;

describe("daily AI allowance", () => {
  it("stops at the limit, says when it resets, and is per person", async () => {
    const client = await withProfile(h);
    expect((await status(client)).features.summary).toEqual({ used: 0, limit: 2, cooldown: 0 });
    await summary(client).expect(200);
    await summary(client).expect(200);
    h.ai.calls = [];
    const refused = await summary(client).expect(429);
    expect(refused.body.error.code).toBe("AI_FEATURE_LIMIT");
    expect(refused.body.error.retryAfter).toBeGreaterThan(0);
    expect(refused.body.error.retryAfter).toBeLessThanOrEqual(86_400);
    expect(h.ai.calls).toHaveLength(0);
    expect((await status(client)).features.summary.used).toBe(2);
    await summary(await withProfile(h)).expect(200);
  });

  it("holds under parallel clicks", async () => {
    const client = await withProfile(h);
    h.ai.calls = [];
    const results = await Promise.all(Array.from({ length: 8 }, () => summary(client)));
    expect(results.filter((r) => r.status === 200).length).toBeLessThanOrEqual(2);
    expect(h.ai.calls.length).toBeLessThanOrEqual(2);
  });

  it("does not charge for a request Google turned away", async () => {
    const client = await withProfile(h);
    h.ai.respond = () => {
      throw new AiBusyError();
    };
    await summary(client).expect(429);
    expect((await status(client)).features.summary.used).toBe(0);
  });

  it("makes you wait between presses", async () => {
    const client = await withProfile(cooled);
    await summary(client).expect(200);
    const again = await summary(client).expect(429);
    expect(again.body.error.code).toBe("AI_COOLDOWN");
    expect((await status(client)).features.summary.cooldown).toBeGreaterThan(20);
    await client.post("/suggestions/titles/ai").expect((r) => expect(r.body.error?.code).not.toBe("AI_COOLDOWN"));
  });
});
