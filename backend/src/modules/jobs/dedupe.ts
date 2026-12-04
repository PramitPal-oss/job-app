const COMPANY_NOISE = /\b(pvt|private|ltd|limited|llp|llc|inc|corp|corporation|co|company|technologies|technology|solutions|india)\b/g;
const TITLE_ALIASES: Record<string, string> = { sr: "senior", jr: "junior", dev: "developer", engg: "engineer", swe: "software engineer", fullstack: "full stack" };

// Keeps + and # so that "C", "C++" and "C#" stay different.
const clean = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();

export function normalizeCompany(company: string) {
  const cleaned = clean(company);
  return cleaned.replace(COMPANY_NOISE, " ").replace(/\s+/g, " ").trim() || cleaned;
}

export function normalizeTitle(title: string) {
  return clean(title).split(" ").map((word) => TITLE_ALIASES[word] ?? word).join(" ");
}

/** The city: "Kolkata, West Bengal, IN" and "Kolkata" are the same place. */
export const normalizeLocation = (location: string | null) => clean(location?.split(",")[0] ?? "");

export const normalizedKey = (company: string, title: string, location: string | null) =>
  `${normalizeCompany(company)}|${normalizeTitle(title)}|${normalizeLocation(location)}`;

function similarity(a: string, b: string) {
  const x = new Set(a.split(" "));
  const y = new Set(b.split(" "));
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / (x.size + y.size - shared);
}

export type Match = "same" | "possible" | "different";

/** Compares two normalized keys. Only a complete, identical key is certain enough to merge. */
export function compareKeys(a: string, b: string): Match {
  const [companyA = "", titleA = "", placeA = ""] = a.split("|");
  const [companyB = "", titleB = "", placeB = ""] = b.split("|");
  if (companyA !== companyB) return "different";
  if (a === b && placeA) return "same";
  const placesCompatible = !placeA || !placeB || placeA === placeB || placeA.includes(placeB) || placeB.includes(placeA);
  return placesCompatible && similarity(titleA, titleB) >= 0.6 ? "possible" : "different";
}
