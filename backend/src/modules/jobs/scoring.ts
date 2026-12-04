import type { ScoreFactor } from "../ai/entities/job-score.entity";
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

/** Different spellings of one skill. "React.js" in a CV must match "React" in a job. */
const ALIASES = [
  ["react", "react.js", "reactjs"],
  ["next.js", "nextjs"],
  ["node.js", "nodejs", "node"],
  ["express", "express.js", "expressjs"],
  ["vue", "vue.js", "vuejs"],
  ["angular", "angularjs", "angular.js"],
  ["javascript", "javascript (es6+)", "es6"],
  ["html", "html5"],
  ["css", "css3"],
  ["postgresql", "postgres"],
  ["mongodb", "mongo"],
  ["rest apis", "rest api", "restful apis", "restful api"],
  ["tailwind css", "tailwind", "tailwindcss"],
  ["material-ui", "material ui", "mui"],
  ["shadcn/ui", "shadcn", "shadcn ui"],
  ["ci/cd", "ci cd"],
];

const CITY_ALIASES = [
  ["bengaluru", "bangalore"],
  ["kolkata", "calcutta"],
  ["mumbai", "bombay"],
  ["chennai", "madras"],
  ["gurugram", "gurgaon"],
];
const cityNames = (city: string) => CITY_ALIASES.find((group) => group.includes(city.toLowerCase())) ?? [city.toLowerCase()];

const spellings = (term: string) => ALIASES.find((group) => group.includes(term.toLowerCase())) ?? [term];
export const canonicalSkill = (term: string) => spellings(term)[0]!.toLowerCase();

/** Whole-term match that also works for "C++", "C#" and ".NET". */
function mentionsExactly(haystack: string, term: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}+#])`, "iu").test(haystack);
}

export function requiredExperience(text: string): { min: number; max: number | null } | null {
  const range = /(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*\+?\s*(?:years|yrs)/i.exec(text);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const atLeast = /(\d{1,2})\s*\+?\s*(?:years|yrs)(?:\s+of)?(?:\s+\w+){0,2}\s+experience/i.exec(text);
  return atLeast ? { min: Number(atLeast[1]), max: null } : null;
}

export const mentions = (haystack: string, term: string) => spellings(term).some((s) => mentionsExactly(haystack, s));

export type Candidate = {
  skills: string[];
  /** Starred skills count double. */
  topSkills?: string[];
  titles: string[];
  years: number | null;
  minExperience: number | null;
  maxExperience: number | null;
  locations: string[];
  workModes: string[];
  excludeWords: string[];
};

export type ScorableJob = { title: string; description: string; location: string | null; workMode: string | null };

export type BasicScore = { score: number; reason: string; matchedSkills: string[]; missingSkills: string[]; factors: ScoreFactor[]; hidden: boolean };

// Maximum points per rule; they add up to 100. Unknown information earns half.
const WEIGHT = { title: 30, skills: 35, experience: 15, location: 10, workMode: 10 };

export function basicScore(candidate: Candidate, job: ScorableJob): BasicScore {
  const text = `${job.title}\n${job.description}`;

  const excluded = candidate.excludeWords.find((word) => mentions(text, word));
  if (excluded) {
    return { score: 0, reason: `Hidden: mentions "${excluded}".`, matchedSkills: [], missingSkills: [], factors: [], hidden: true };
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
  const own = new Set(candidate.skills.map(canonicalSkill));
  const missingSkills = VOCABULARY.filter((skill) => !own.has(canonicalSkill(skill)) && mentions(text, skill));
  const asked = matchedSkills.length + missingSkills.length;
  const top = new Set((candidate.topSkills ?? []).map(canonicalSkill));
  const weight = (skill: string) => (top.has(canonicalSkill(skill)) ? 2 : 1);
  const matchedWeight = matchedSkills.reduce((sum, s) => sum + weight(s), 0);
  const askedWeight = matchedWeight + missingSkills.length;
  const skillFit = askedWeight ? matchedWeight / askedWeight : 0.5;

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
            return wanted.startsWith("remote") ? job.workMode === "remote" : cityNames(wanted).some((name) => place.includes(name));
          })
        ? 1
        : 0;

  const modeFit = !candidate.workModes.length || !job.workMode ? 0.5 : candidate.workModes.includes(job.workMode) ? 1 : 0;

  const factor = (label: string, fit: number, max: number): ScoreFactor => ({ label, points: Math.round(fit * max), max });
  const factors = [
    factor(asked ? `Skills: ${matchedSkills.length} of ${asked} listed skills in your profile` : "Skills: none listed", skillFit, WEIGHT.skills),
    factor(titleFit === 1 ? "Job title matches yours" : titleFit > 0 ? "Job title is partly like yours" : "Job title differs", titleFit, WEIGHT.title),
    factor(
      !needed || years === null ? "Experience: not stated or unknown" : `Experience: asks ${needed.min}${needed.max === null ? "+" : `-${needed.max}`} years, you have ${years}`,
      experienceFit,
      WEIGHT.experience,
    ),
    factor(locationFit === 1 ? "Location is in your preferences" : locationFit === 0 ? "Location is outside your preferences" : "Location: no preference or unknown", locationFit, WEIGHT.location),
    factor(modeFit === 1 ? "Work mode matches" : modeFit === 0 ? "Work mode differs" : "Work mode: no preference or unknown", modeFit, WEIGHT.workMode),
  ];
  // The total is the sum of what is shown, so the breakdown always adds up.
  const score = factors.reduce((sum, f) => sum + f.points, 0);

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
  return { score, reason, matchedSkills, missingSkills, factors, hidden };
}
