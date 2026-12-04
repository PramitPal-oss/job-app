import { describe, expect, it } from "vitest";
import { z } from "zod";
import { issueSummary, repair } from "../../src/modules/ai/repair";

const schema = z.object({ name: z.string().max(5), note: z.string().optional(), tags: z.array(z.string().max(3)).max(2), years: z.number() });

describe("AI reply repair", () => {
  it("trims over-long values and drops nulls", () => {
    const result = repair(schema, { name: "abcdefgh", note: null, tags: ["longer", "ok", "extra"], years: 3 });
    expect(result.data).toEqual({ name: "abcde", tags: ["lon", "ok"], years: 3 });
  });

  it("still rejects a wrong shape, and reports no values", () => {
    const result = repair(schema, { name: "secret value", tags: "no", years: "three" });
    expect(result.success).toBe(false);
    expect(JSON.stringify(issueSummary(result.error!.issues))).not.toContain("secret");
  });
});
