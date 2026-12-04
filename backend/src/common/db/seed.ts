import { JobScore } from "../../modules/ai/entities/job-score.entity";
import { JobSource } from "../../modules/jobs/entities/job-source.entity";
import { Job } from "../../modules/jobs/entities/job.entity";
import { Preference } from "../../modules/preferences/entities/preference.entity";
import { Profile } from "../../modules/profile/entities/profile.entity";
import { User } from "../../modules/users/entities/user.entity";
import { parseEnv } from "../config/env";
import { createDataSource } from "./data-source";

// Invented companies and .invalid URLs: nothing here points at a real listing.
const samples = [
  { n: 1, title: "Full Stack Developer", company: "Brightloop Labs", location: "Kolkata", workMode: "hybrid", score: 86, matched: ["TypeScript", "React", "Node.js"], missing: ["AWS"] },
  { n: 2, title: "Backend Engineer", company: "Kestrel Finserv", location: "Bengaluru", workMode: "onsite", score: 72, matched: ["Node.js", "PostgreSQL"], missing: ["Kafka"] },
  { n: 3, title: "Frontend Developer", company: "Tidewater Analytics", location: "Remote India", workMode: "remote", score: 64, matched: ["React", "TypeScript"], missing: ["GraphQL"] },
] as const;

async function main() {
  const env = parseEnv(process.env);
  if (env.NODE_ENV === "production") throw new Error("Refusing to seed a production database");

  const db = createDataSource(env.DATABASE_URL);
  await db.initialize();
  try {
    await db.transaction(async (m) => {
      const email = "demo@example.com";
      await m.upsert(User, { email }, ["email"]);
      const user = await m.findOneByOrFail(User, { email });

      await m.upsert(Profile, { userId: user.id, skills: ["TypeScript", "React", "Node.js", "PostgreSQL"], titles: ["Full Stack Developer"], yearsExperience: 2, source: "manual", confirmedAt: new Date() }, ["userId"]);
      await m.upsert(Preference, { userId: user.id, titles: ["Full Stack Developer"], locations: ["Kolkata", "Remote India"], workModes: ["hybrid", "remote"], minExperience: 1, maxExperience: 4 }, ["userId"]);

      for (const s of samples) {
        const source = { platform: "sample", externalId: `sample-${s.n}` };
        if (await m.findOneBy(JobSource, source)) continue; // safe to run twice

        const job = await m.save(Job, {
          title: s.title,
          company: s.company,
          location: s.location,
          workMode: s.workMode,
          description: `Sample description for ${s.title} at ${s.company}.`,
          postedAt: new Date(Date.now() - s.n * 86_400_000),
          normalizedKey: `${s.company}|${s.title}|${s.location}`.toLowerCase(),
        });
        await m.insert(JobSource, { ...source, jobId: job.id, url: `https://jobs.example.invalid/${s.n}` });
        await m.insert(JobScore, { userId: user.id, jobId: job.id, profileVersion: 1, score: s.score, kind: "basic", reason: "Sample score", matchedSkills: [...s.matched], missingSkills: [...s.missing] });
      }
    });
    console.log("Seeded sample data");
  } finally {
    await db.destroy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
