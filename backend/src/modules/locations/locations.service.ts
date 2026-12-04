// City data: GeoNames (https://www.geonames.org), licensed CC BY 4.0. Indian places with 5000+ people.
import data from "./cities-in.json";

export type City = { name: string; state: string };

// Largest first. The third value, if present, holds other spellings (Bangalore, Calcutta).
const cities = (data as unknown as [string, string, string[]?][]).map(([name, state, other = []]) => ({
  name,
  state,
  keys: [name, ...other].map((n) => n.toLowerCase()),
}));

export function searchCities(query: string, limit = 20): City[] {
  const q = query.trim().toLowerCase();
  const rank = (keys: string[]) => {
    if (!q || keys[0]!.startsWith(q)) return 0;
    if (keys.some((k) => k.startsWith(q))) return 1;
    return keys[0]!.includes(` ${q}`) ? 2 : -1;
  };
  return cities
    .map((city) => ({ city, rank: rank(city.keys) }))
    .filter((m) => m.rank >= 0)
    .sort((a, b) => a.rank - b.rank) // stable, so population order holds within a rank
    .slice(0, limit)
    .map(({ city }) => ({ name: city.name, state: city.state }));
}
