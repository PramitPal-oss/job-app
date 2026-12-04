import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AiUnavailableError } from "../../src/modules/ai/ai.errors";
import { checkAgainstCv } from "../../src/modules/cv-review/ai-review";
import { basicChecks } from "../../src/modules/cv-review/basic-checks";
import { reviewResponseSchema } from "../../src/modules/cv-review/cv-review.schema";
import { htmlToLines } from "../../src/modules/profile/cv.parser";
import { createHarness, onboarded, type Harness } from "../helpers";

const CV = `Experience
• Built React dashboards for the risk team
• Worked on the messaging module
• Wrote unit tests with Jest
Education
B.Tech 2019
Skills
React, Node.js`;

const aiReply = {
  summary: "Clear work history. You raised revenue 900%.",
  good: ["Dates are easy to follow."],
  items: [
    { priority: "medium", category: "Wording", title: "Vague verb", quote: "Worked on the messaging module", where: "Experience", why: "Unclear.", rewrite: "Built the messaging module used by 40 teams." },
    { priority: "high", category: "Impact", title: "Made up line", quote: "Led a team of ten", where: "Experience", why: "x", rewrite: "y" },
  ],
};

describe("review rules", () => {
  it("checks the CV without AI", () => {
    const titles = basicChecks(CV).map((c) => c.title);
    expect(titles).toContain("There is no summary heading near the top");
    expect(titles).toContain("3 of 3 bullet points have no numbers");
    expect(titles.some((t) => t.includes("Education heading"))).toBe(false);
    expect(htmlToLines("<p>Skills</p><ul><li>React &amp; Redux</li></ul>")).toContain("• React & Redux");
  });

  it("drops invented quotes and numbers", () => {
    const result = checkAgainstCv(aiReply as never, CV);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]!.rewrite).toBe("Built the messaging module used by [X] teams.");
    expect(result.summary).toBe("Clear work history.");
  });
});

let h: Harness;
beforeAll(async () => (h = await createHarness({ AI_COOLDOWN_SECONDS: "0", GEMINI_DAILY_LIMIT: "100" })));
afterAll(async () => h?.close());
beforeEach(() => {
  h.ai.calls = [];
  h.ai.respond = () => aiReply;
});

/** A minimal one-page PDF with one text line per entry. */
function pdf(lines: string[]) {
  const stream = `BT /F1 10 Tf 40 780 Td ${lines.map((l) => `(${l.replace(/[()\\]/g, "\\$&")}) Tj 0 -14 Td`).join(" ")} ET`;
  const objects = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${stream.length}>>stream\n${stream}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj${o}endobj\n`;
    return at;
  });
  const xref = body.length;
  body += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body, "latin1");
}

const file = () => pdf(["Experience", "Built React dashboards for the risk team", "Worked on the messaging module", "Education", "B.Tech from an example institute", "Skills", "React and Node.js"]);

describe("cv review", () => {
  const send = (client: Awaited<ReturnType<typeof onboarded>>["client"], consent = "true", body = file()) =>
    client.send("post", "/cv-review").field("consent", consent).attach("file", body, { filename: "cv.pdf", contentType: "application/pdf" });

  it("saves only the review, marks items done, and deletes it", async () => {
    const { client } = await onboarded(h);
    expect((await client.get("/cv-review").expect(200)).body.review).toBeNull();
    await send(client, "false").expect(400);
    expect(h.ai.calls).toHaveLength(0);

    const { review } = reviewResponseSchema.parse((await send(client).expect(201)).body);
    expect(review!.kind).toBe("ai");
    expect(review!.items.map((i) => i.source)).toContain("basic");
    expect(review!.items.map((i) => i.title)).toContain("Vague verb");
    expect(review!.items.map((i) => i.title)).not.toContain("Made up line");
    const [row] = await h.db.query("SELECT data::text AS data FROM cv_reviews");
    expect(row.data).not.toContain("example institute"); // the CV text itself is not kept

    await client.put(`/cv-review/items/${review!.items[0]!.id}`, { done: true }).expect(204);
    expect((await client.get("/cv-review")).body.review.items[0].done).toBe(true);
    await client.put("/cv-review/items/nope", { done: true }).expect(404);

    const other = await onboarded(h);
    expect((await other.client.get("/cv-review")).body.review).toBeNull();

    await client.delete("/cv-review").expect(204);
    expect((await client.get("/cv-review")).body.review).toBeNull();
  });

  it("allows two a day; unreadable files and AI failures are free", async () => {
    const { client } = await onboarded(h);
    const used = async () => (await client.get("/ai/limits")).body.features.review.used;
    await send(client, "true", pdf(["x"])).expect(422);
    expect(await used()).toBe(0);

    h.ai.respond = () => {
      throw new AiUnavailableError();
    };
    const basic = (await send(client).expect(201)).body.review;
    expect(basic).toMatchObject({ kind: "basic", summary: null });
    expect(await used()).toBe(0);

    h.ai.respond = () => aiReply;
    await send(client).expect(201);
    h.ai.respond = () => {
      throw new AiUnavailableError();
    };
    await send(client).expect(503); // the full review stays
    expect((await client.get("/cv-review")).body.review.kind).toBe("ai");

    h.ai.respond = () => aiReply;
    await send(client).expect(201);
    expect((await send(client).expect(429)).body.error.code).toBe("AI_FEATURE_LIMIT");

    await client.delete("/profile").expect(204);
    expect((await client.get("/cv-review")).body.review).toBeNull();
  });
});
