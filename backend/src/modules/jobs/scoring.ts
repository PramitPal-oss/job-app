import { normalizeTitle } from "./dedupe";

/** Used to spot skills a job asks for that the person doesn't list. Extend as needed. */
const VOCABULARY = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", ".NET", "Go", "Rust", "PHP", "Ruby", "Kotlin", "Swift", "Scala",
  "React", "Next.js", "Angular", "Vue", "Svelte", "HTML", "CSS", "Tailwind", "Redux", "Node.js", "Express", "NestJS",
  "Django", "Flask", "FastAPI", "Spring Boot", "Laravel", "Rails", "GraphQL", "REST APIs", "gRPC",
  "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch", "Kafka", "RabbitMQ",
  "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "Jenkins", "CI/CD", "Linux", "Git",
  "Jest", "Playwright", "Selenium", "React Native", "Flutter", "Android", "iOS",
  "Machine Learning", "Pandas", "TensorFlow", "PyTorch", "Spark", "Airflow", "Power BI", "Tableau", "Excel", "Figma",
];

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole-term match that also works for "C++", "C#" and ".NET". */
export function mentions(haystack: string, term: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}+#])`, "iu").test(haystack);
}

export function requiredExperience(text: string): { min: number; max: number | null } | null {
  const range = /(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*\+?\s*(?:years|yrs)/i.exec(text);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const atLeast = /(\d{1,2})\s*\+?\s*(?:years|yrs)(?:\s+of)?(?:\s+\w+){0,2}\s+experience/i.exec(text);
  return atLeast ? { min: Number(atLeast[1]), max: null } : null;
}

export type Candidate = {
  skills: string[];
  titles: string[];
  years: number | null;
  minExperience: number | null;
  maxExperience: number | null;
  locations: string[];
  workModes: string[];
  excludeWords: string[];
};

export type ScorableJob = { title: string; description: string; location: string | null; workMode: string | null };

export type BasicScore = { score: number; reason: string; matchedSkills: string[]; missingSkills: string[]; hidden: boolean };

// Maximum points per rule; they add up to 100. Unknown information earns half.
const WEIGHT = { title: 30, skills: 35, experience: 15, location: 10, workMode: 10 };

export function basicScore(candidate: Candidate, job: ScorableJob): BasicScore {
  const text = `${job.title}\n${job.description}`;

  const excluded = candidate.excludeWords.find((word) => mentions(text, word));
  if (excluded) {
    return { score: 0, reason: `Hidden: mentions "${excluded}".`, matchedSkills: [], missingSkills: [], hidden: true };
  }

  const title = new Set(normalizeTitle(job.title).split(" "));
  const titleFit = Math.max(
    0,
    ...candidate.titles.map((wanted) => {
      const words = normalizeTitle(wanted).split(" ");
      return words.filter((w) => title.has(w)).length / words.length;
    }),
  );

  const matchedSkills = candidate.skills.filter((skill) => mentions(text, skill));
  const own = new Set(candidate.skills.map((s) => s.toLowerCase()));
  const missingSkills = VOCABULARY.filter((skill) => !own.has(skill.toLowerCase()) && mentions(text, skill));
  const asked = matchedSkills.length + missingSkills.length;
  const skillFit = asked ? matchedSkills.length / asked : 0.5;

  const needed = requiredExperience(text);
  const years = candidate.years;
  let experienceFit = 0.5;
  if (needed && years !== null) {
    if (years < needed.min) experienceFit = Math.max(0, 1 - (needed.min - years) / 3);
    else experienceFit = needed.max !== null && years > needed.max + 2 ? 0.5 : 1;
    // The person's own limits on what they want to be asked for.
    if (candidate.maxExperience !== null && needed.min > candidate.maxExperience) experienceFit = 0;
    if (candidate.minExperience !== null && needed.max !== null && needed.max < candidate.minExperience) experienceFit = 0;
  }

  const place = job.location?.toLowerCase() ?? "";
  const locationFit =
    !candidate.locations.length || (!place && job.workMode !== "remote")
      ? 0.5
      : candidate.locations.some((l) => {
            const wanted = l.toLowerCase();
            return wanted.startsWith("remote") ? job.workMode === "remote" : place.includes(wanted);
          })
        ? 1
        : 0;

  const modeFit = !candidate.workModes.length || !job.workMode ? 0.5 : candidate.workModes.includes(job.workMode) ? 1 : 0;

  const score = Math.round(
    titleFit * WEIGHT.title +
      skillFit * WEIGHT.skills +
      experienceFit * WEIGHT.experience +
      locationFit * WEIGHT.location +
      modeFit * WEIGHT.workMode,
  );

  const reason = [
    asked ? `${matchedSkills.length} of ${asked} listed skills found in your profile.` : "No known skills listed.",
    titleFit >= 0.5 ? "Title matches." : "Title differs.",
    locationFit === 0 ? "Location is outside your list." : "",
    needed && years !== null && years < needed.min ? `Asks for ${needed.min}+ years; you have ${years}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  // A job sharing neither title words nor skills with the person is noise from another search.
  const hidden = titleFit < 0.5 && matchedSkills.length === 0;
  return { score, reason, matchedSkills, missingSkills, hidden };
}
