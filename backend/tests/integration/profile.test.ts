import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AiLimitError } from "../../src/modules/ai/ai.errors";
import { DOCX_MIME, PDF_MIME } from "../../src/modules/profile/cv.parser";
import { Client, createHarness, prefsBody, profileBody, type Harness } from "../helpers";

let h: Harness;
beforeAll(async () => (h = await createHarness({ CV_MAX_BYTES: "20000" })));
afterAll(async () => h?.close());

const CV = "Full Stack Developer with three years of TypeScript, React and Node.js. Contact me@secret.com or +91 98765 43210.";

async function docx(text: string) {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>');
  zip.file("_rels/.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file("word/document.xml", `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

function pdf(text: string) {
  const stream = `BT /F1 10 Tf 20 700 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, "latin1");
}

const upload = (client: Client, file: Buffer, contentType: string) =>
  client.send("post", "/profile/cv").attach("file", file, { filename: "cv", contentType });

const aiProfile = {
  skills: ["TypeScript", "typescript", "React"],
  yearsExperience: 3,
  titles: ["Full Stack Developer"],
  workHistory: [{ company: "Example Widgets", title: "Engineer", location: "Kolkata", start: "Jun 2023", end: "Present", bullets: ["• Built dashboards.", "Cut load time by 40%."] }],
  education: [{ institution: "Example Institute", degree: "B.Tech", end: "2019", grade: "7.5/10" }],
  projects: [{ name: "Todo", technologies: "React, Node.js", bullets: ["Shipped it."] }],
  summary: "Builds web apps.",
};

async function signedIn() {
  const client = new Client(h);
  await client.signIn();
  return client;
}

describe("CV upload", () => {
  it.each([["DOCX", () => docx(CV), DOCX_MIME], ["PDF", async () => pdf(CV), PDF_MIME]])(
    "turns a %s into an unconfirmed draft and strips identifiers first",
    async (_name, build, mime) => {
      const client = await signedIn();
      h.ai.respond = () => aiProfile;
      const res = await upload(client, await build(), mime).expect(201);
      expect(res.body.profile).toMatchObject({ skills: ["typescript", "React"], source: "ai", confirmedAt: null, profileVersion: 1 });
      expect(res.body.notice).toMatch(/identifying details/);
      // Every bullet survives, one per line.
      expect(res.body.profile.workHistory[0]).toMatchObject({ location: "Kolkata", summary: "Built dashboards.\nCut load time by 40%." });
      expect(res.body.profile.education).toEqual([{ institution: "Example Institute", degree: "B.Tech", end: "2019", grade: "7.5/10" }]);
      expect(res.body.profile.projects[0]).toMatchObject({ name: "Todo", description: "Shipped it." });
      const prompt = h.ai.calls.at(-1)!.prompt;
      expect(prompt).toContain("TypeScript");
      expect(prompt).not.toMatch(/secret\.com|98765/);
    },
  );

  it("rejects wrong types, fake content, large files and unreadable files", async () => {
    const client = await signedIn();
    await upload(client, Buffer.from("hello"), "text/plain").expect(415);
    await upload(client, Buffer.from("not really a pdf"), PDF_MIME).expect(415);
    await upload(client, Buffer.alloc(30_000, "a"), PDF_MIME).expect(413);
    expect((await upload(client, await docx("too short"), DOCX_MIME).expect(422)).body.error.code).toBe("CV_UNREADABLE");
  });

  it("returns clear errors when AI fails, and manual entry still works", async () => {
    const client = await signedIn();
    h.ai.respond = () => ({ nonsense: true });
    const bad = await upload(client, await docx(CV), DOCX_MIME).expect(503);
    expect(bad.body.error).toMatchObject({ code: "AI_UNAVAILABLE", message: expect.stringContaining("manually") });
    h.ai.respond = () => {
      throw new AiLimitError();
    };
    expect((await upload(client, await docx(CV), DOCX_MIME).expect(429)).body.error.code).toBe("AI_LIMIT_REACHED");
    await client.put("/profile", profileBody).expect(200);
  });
});

describe("profile and preferences", () => {
  it("bumps the version on every edit and needs confirmation", async () => {
    const client = await signedIn();
    await client.get("/profile").expect(404);
    await client.put("/profile", profileBody).expect(200);
    expect((await client.get("/jobs").expect(409)).body.error.code).toBe("PROFILE_NOT_CONFIRMED");
    await client.post("/profile/confirm").expect(200);
    const edited = await client.put("/profile", { ...profileBody, yearsExperience: 4 }).expect(200);
    expect(edited.body.profile).toMatchObject({ profileVersion: 2, confirmedAt: expect.any(String) });
    await client.get("/jobs").expect(200);
    expect((await client.delete("/profile/cv").expect(200)).body.profile.cvUploadedAt).toBeNull();
    await client.delete("/profile").expect(204);
    await client.get("/profile").expect(404);
  });

  it("stores headline, top skills and notice period, and keeps them when left out", async () => {
    const client = await signedIn();
    const saved = await client.put("/profile", { ...profileBody, headline: "Software Engineer", topSkills: ["react", "Cobol"] }).expect(200);
    expect(saved.body.profile).toMatchObject({ headline: "Software Engineer", topSkills: ["react"] });
    expect((await client.put("/profile", profileBody).expect(200)).body.profile).toMatchObject({ headline: "Software Engineer", topSkills: ["react"] });
    expect((await client.put("/profile", { ...profileBody, skills: ["Node.js"] }).expect(200)).body.profile.topSkills).toEqual([]);
    await client.put("/profile", { ...profileBody, topSkills: ["a", "b", "c", "d", "e", "f"] }).expect(400);

    await client.put("/preferences", { ...prefsBody, noticePeriod: "30" }).expect(200);
    const { noticePeriod: _, ...without } = prefsBody;
    expect((await client.put("/preferences", without).expect(200)).body.preferences.noticePeriod).toBe("30");
    await client.put("/preferences", { ...prefsBody, noticePeriod: "45" }).expect(400);
  });

  it("offers AI summaries without saving them or accepting invented numbers", async () => {
    const client = await signedIn();
    // An earlier test hit the pretend daily AI limit.
    await h.redis.del(`ai-limit:${new Date().toISOString().slice(0, 10)}`);
    await client.post("/profile/summary/ai").expect(404);
    await client.put("/profile", { ...profileBody, summary: "Mine.", workHistory: [{ company: "Secret Corp", title: "Engineer", summary: "Cut load time by 40%." }] }).expect(200);
    h.ai.respond = () => ({ options: ["Engineer with 3 years who cut load time by 40%.", "Engineer who saved 99% of costs.", "  "] });
    const res = await client.post("/profile/summary/ai").expect(200);
    expect(res.body.options).toEqual(["Engineer with 3 years who cut load time by 40%."]);
    expect(h.ai.calls.at(-1)!.prompt).not.toContain("Secret Corp");
    expect((await client.get("/profile")).body.profile.summary).toBe("Mine.");
    h.ai.respond = () => ({ options: ["I saved 99%."] });
    await client.post("/profile/summary/ai").expect(503);
  });

  it("validates and returns preferences", async () => {
    const client = await signedIn();
    expect((await client.get("/preferences").expect(200)).body.preferences.titles).toEqual([]);
    await client.put("/preferences", { ...prefsBody, minExperience: 9, maxExperience: 1 }).expect(400);
    await client.put("/preferences", { ...prefsBody, workModes: ["moon"] }).expect(400);
    await client.put("/preferences", { ...prefsBody, locations: [] }).expect(400);
    expect((await client.get("/locations/cities?q=kolk").expect(200)).body.cities[0].name).toBe("Kolkata");
    await new Client(h).get("/locations/cities").expect(401);
    expect((await client.put("/preferences", prefsBody).expect(200)).body.preferences).toEqual(prefsBody);
  });
});
