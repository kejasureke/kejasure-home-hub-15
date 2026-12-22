import { listings, type Listing, type ListingKind } from "./listings";

export interface ExploreFilter {
  id: string;
  label: string;
  test: (l: Listing) => boolean;
}

const text = (l: Listing) => `${l.title} ${l.estate} ${l.nearbyLandmarks.join(" ")}`;
const between = (min: number, max: number) => (l: Listing) => l.price >= min && l.price < max;
const kindOf = (...kinds: string[]) => (l: Listing) => kinds.includes(l.commercialType ?? "");

// The same groups the website's Explore page offers, so both find the same homes.
const types: Record<ListingKind, ExploreFilter[]> = {
  rental: [
    { id: "bedsitter", label: "Bedsitters", test: (l) => l.bedrooms === 0 || /bedsit/i.test(l.title) },
    { id: "1br", label: "1 bedroom", test: (l) => l.bedrooms === 1 },
    { id: "2br", label: "2 bedroom", test: (l) => l.bedrooms === 2 },
    { id: "3br", label: "3+ bedroom", test: (l) => l.bedrooms >= 3 },
    { id: "studio", label: "Studio", test: (l) => /studio/i.test(l.title) },
    { id: "furnished", label: "Furnished", test: (l) => l.furnished === true },
    { id: "pets", label: "Pet friendly", test: (l) => l.petFriendly === true },
    { id: "parking", label: "With parking", test: (l) => l.amenities.some((a) => /parking/i.test(a)) },
    { id: "shared", label: "Shared / roommates", test: (l) => l.sharedRoom === true },
  ],
  shortstay: [
    { id: "studio", label: "Studio stays", test: (l) => /studio/i.test(l.title) },
    { id: "1br", label: "1BR apartments", test: (l) => l.bedrooms === 1 },
    { id: "family", label: "2BR+ family", test: (l) => l.bedrooms >= 2 },
    { id: "beach", label: "Beachfront", test: (l) => /beach|diani|mombasa|coast/i.test(text(l)) },
    { id: "city", label: "City centre", test: (l) => /cbd|westlands|kilimani|upper hill/i.test(l.estate) },
    { id: "airport", label: "Near airport", test: (l) => /embakasi|syokimau|jkia|airport/i.test(text(l)) },
  ],
  commercial: [
    { id: "retail", label: "Shops & retail", test: kindOf("shop", "supermarket", "showroom") },
    { id: "office", label: "Offices", test: kindOf("office", "coworking") },
    { id: "godown", label: "Godowns & warehouses", test: kindOf("godown", "warehouse") },
    { id: "hospitality", label: "Hospitality", test: kindOf("hotel", "restaurant", "bar", "club") },
    { id: "health", label: "Health & wellness", test: kindOf("clinic", "pharmacy", "gym", "salon") },
    { id: "industrial", label: "Industrial & auto", test: kindOf("hardware", "garage", "petrol_station") },
  ],
};

const budgets: Record<ListingKind, ExploreFilter[]> = {
  rental: [
    { id: "p0", label: "Under KES 20,000", test: between(0, 20000) },
    { id: "p1", label: "KES 20,000 – 40,000", test: between(20000, 40000) },
    { id: "p2", label: "KES 40,000 – 70,000", test: between(40000, 70000) },
    { id: "p3", label: "KES 70,000 and above", test: between(70000, Infinity) },
  ],
  shortstay: [
    { id: "p0", label: "Under KES 3,000 a night", test: between(0, 3000) },
    { id: "p1", label: "KES 3,000 – 6,000 a night", test: between(3000, 6000) },
    { id: "p2", label: "KES 6,000 – 12,000 a night", test: between(6000, 12000) },
    { id: "p3", label: "KES 12,000 and above", test: between(12000, Infinity) },
  ],
  commercial: [
    { id: "p0", label: "Under KES 50,000", test: between(0, 50000) },
    { id: "p1", label: "KES 50,000 – 150,000", test: between(50000, 150000) },
    { id: "p2", label: "KES 150,000 – 400,000", test: between(150000, 400000) },
    { id: "p3", label: "KES 400,000 and above", test: between(400000, Infinity) },
  ],
};

function areas(kind: ListingKind): ExploreFilter[] {
  const counts = new Map<string, number>();
  for (const l of listings) if (l.type === kind && !l.corporate && l.estate) counts.set(l.estate, (counts.get(l.estate) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([estate]) => ({ id: `area:${estate}`, label: estate, test: (l: Listing) => l.estate === estate }));
}

export interface ExploreGroup {
  title: string;
  filters: (ExploreFilter & { count: number })[];
}

export function exploreGroups(kind: ListingKind): ExploreGroup[] {
  const ofKind = listings.filter((l) => l.type === kind && !l.corporate);
  const counted = (filters: ExploreFilter[]) =>
    filters.map((f) => ({ ...f, count: ofKind.filter(f.test).length })).filter((f) => f.count > 0);
  return [
    { title: "By type", filters: counted(types[kind]) },
    { title: "By budget", filters: counted(budgets[kind]) },
    { title: "By area", filters: counted(areas(kind)) },
  ].filter((group) => group.filters.length > 0);
}

export function exploreResults(kind: ListingKind, filterId: string): { label: string; homes: Listing[] } {
  const filter = [...types[kind], ...budgets[kind], ...areas(kind)].find((f) => f.id === filterId);
  if (!filter) return { label: "Homes", homes: [] };
  return { label: filter.label, homes: listings.filter((l) => l.type === kind && !l.corporate && filter.test(l)) };
}
