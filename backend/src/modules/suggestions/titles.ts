/** Common titles in India's software job listings. Short titles search better than long ones. */
export const COMMON_TITLES = [
  "Software Engineer", "Software Developer", "Full Stack Developer", "Full Stack Engineer", "Frontend Developer", "Frontend Engineer",
  "Backend Developer", "Backend Engineer", "React Developer", "Next.js Developer", "Angular Developer", "Vue Developer",
  "Node.js Developer", "JavaScript Developer", "TypeScript Developer", "MERN Stack Developer", "Java Developer", "Python Developer",
  "Django Developer", ".NET Developer", "PHP Developer", "Laravel Developer", "Golang Developer", "Ruby on Rails Developer",
  "Android Developer", "iOS Developer", "React Native Developer", "Flutter Developer", "Mobile App Developer",
  "Web Developer", "UI Developer", "UI/UX Designer", "Product Designer",
  "DevOps Engineer", "Site Reliability Engineer", "Cloud Engineer", "Platform Engineer", "System Administrator",
  "Data Analyst", "Data Engineer", "Data Scientist", "Machine Learning Engineer", "AI Engineer", "Generative AI Engineer", "AI Developer", "Prompt Engineer", "Business Analyst",
  "Database Administrator", "QA Engineer", "Test Automation Engineer", "SDET", "Security Engineer", "Cybersecurity Analyst",
  "Technical Lead", "Engineering Manager", "Solutions Architect", "Software Architect", "Product Manager", "Project Manager",
  "Scrum Master", "Technical Support Engineer", "Embedded Software Engineer", "Salesforce Developer", "SAP Consultant",
];

const LEVELS = /\b(senior|sr|junior|jr|lead|principal|staff|associate|trainee|intern|fresher|sde[ -]?[1-4]?|i{1,3}|iv|[1-4])\b\.?/gi;

/** "Sr. Full-Stack Developer II (Remote) - Payments" becomes "Full Stack Developer". */
export function baseTitle(title: string) {
  return title
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .split(/\s[-–|:]\s|[|,@]/)[0]!
    .replace(/full[\s-]?stack/gi, "Full Stack")
    .replace(/front[\s-]?end/gi, "Frontend")
    .replace(/back[\s-]?end/gi, "Backend")
    .replace(LEVELS, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–]+|[\s\-–.]+$/g, "");
}

/** So "AI engineering" finds "AI Engineer" and "web development" finds "Web Developer". */
const stem = (word: string) => word.replace(/^engineering$/, "engineer").replace(/^develop(ment|ing)$/, "develop").replace(/^(design|test|manag|analy)(ing|ment|sis|tics)$/, "$1");

export type TitleSuggestion = { title: string; count: number };

/** Short words must start a word, so "ai" doesn't match "Maintenance". */
const matchesWord = (title: string, word: string) =>
  word.length > 2 ? title.toLowerCase().includes(word) : title.toLowerCase().split(/[\s/.-]+/).some((part) => part.startsWith(word));

/** Curated titles plus those seen at least twice in the user's own jobs. */
export function suggestTitles(query: string, jobTitles: string[], limit = 8): TitleSuggestion[] {
  const known = new Map(COMMON_TITLES.map((title) => [title.toLowerCase(), { title, count: 0, curated: true }]));
  for (const raw of jobTitles) {
    const title = baseTitle(raw);
    if (title.length < 3 || title.length > 50) continue;
    const entry = known.get(title.toLowerCase()) ?? { title, count: 0, curated: false };
    entry.count += 1;
    known.set(title.toLowerCase(), entry);
  }
  const words = query.toLowerCase().replace(/full[\s-]?stack/g, "full stack").split(/\s+/).filter(Boolean).map(stem);
  const startsWith = (title: string) => (title.toLowerCase().startsWith(words.join(" ")) ? 0 : 1);
  return [...known.values()]
    .filter((e) => (e.curated || e.count >= 2) && words.every((w) => matchesWord(e.title, w)))
    .sort((a, b) => startsWith(a.title) - startsWith(b.title) || b.count - a.count)
    .slice(0, limit)
    .map(({ title, count }) => ({ title, count }));
}
