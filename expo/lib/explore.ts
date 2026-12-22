import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { Segment } from "./home-state";
import type { Listing } from "./listings";
import type { ServiceProvider } from "./sample-services";

// The website's Explore page: the same groups, wording and matching rules, so both find the same places.
export const OTHER_SERVICES = "Other Services";

export interface ExploreIcon {
  sf: SFSymbol;
  android?: AndroidSymbol;
}

export interface ExploreCategory {
  label: string;
  icon: ExploreIcon;
  test: (l: Listing) => boolean;
}

export interface PriceRange {
  label: string;
  min: number;
  max: number;
}

const kindOf = (...kinds: string[]) => (l: Listing) => kinds.includes(l.commercialType ?? "");
const building: ExploreIcon = { sf: "building.2", android: "apartment" };
const bed: ExploreIcon = { sf: "bed.double", android: "bed" };
const villa: ExploreIcon = { sf: "house.lodge", android: "castle" };

const categories: Record<Exclude<Segment, "Services">, ExploreCategory[]> = {
  Rentals: [
    { label: "Bedsitters", icon: { sf: "door.left.hand.open", android: "door_open" }, test: (l) => l.bedrooms === 0 || /bedsit/i.test(l.title) },
    { label: "1 Bedroom", icon: bed, test: (l) => l.bedrooms === 1 },
    { label: "2 Bedroom", icon: { sf: "house" }, test: (l) => l.bedrooms === 2 },
    { label: "3+ Bedroom", icon: villa, test: (l) => l.bedrooms >= 3 },
    { label: "Studio", icon: building, test: (l) => /studio/i.test(l.title) },
    { label: "Furnished", icon: { sf: "sofa", android: "chair" }, test: (l) => l.furnished === true },
    { label: "Pet Friendly", icon: { sf: "pawprint" }, test: (l) => l.petFriendly === true },
    { label: "With Parking", icon: { sf: "car" }, test: (l) => l.amenities.some((a) => /parking/i.test(a)) },
  ],
  "Short Stays": [
    { label: "Studio Stays", icon: building, test: (l) => /studio/i.test(l.title) },
    { label: "1BR Apartments", icon: bed, test: (l) => l.bedrooms === 1 },
    { label: "2BR+ Family", icon: { sf: "house" }, test: (l) => l.bedrooms >= 2 },
    { label: "Beachfront", icon: { sf: "beach.umbrella", android: "beach_access" }, test: (l) => /beach|diani|mombasa|coast/i.test(l.estate + l.title) },
    { label: "City Center", icon: building, test: (l) => /cbd|westlands|kilimani|upper hill/i.test(l.estate) },
    { label: "Near Airport", icon: { sf: "airplane" }, test: (l) => /embakasi|syokimau|jkia|airport/i.test(l.estate + l.nearbyLandmarks.join(" ")) },
  ],
  "Business Spaces": [
    { label: "Shops & Retail", icon: { sf: "storefront" }, test: kindOf("shop", "supermarket", "showroom") },
    { label: "Offices", icon: { sf: "briefcase" }, test: kindOf("office", "coworking") },
    { label: "Godowns & Warehouses", icon: { sf: "shippingbox" }, test: kindOf("godown", "warehouse") },
    { label: "Hospitality", icon: { sf: "fork.knife" }, test: kindOf("hotel", "restaurant", "bar", "club") },
    { label: "Health & Wellness", icon: { sf: "cross.case" }, test: kindOf("clinic", "pharmacy", "gym", "salon") },
    { label: "Industrial & Auto", icon: { sf: "wrench" }, test: kindOf("hardware", "garage", "petrol_station") },
  ],
  "Corporate Stay": [
    { label: "Diplomatic Zones", icon: { sf: "shield" }, test: (l) => /gigiri|runda|muthaiga/i.test(l.estate) },
    { label: "Serviced Apartments", icon: { sf: "sparkles" }, test: (l) => l.furnished === true },
    { label: "Executive Villas", icon: villa, test: (l) => l.bedrooms >= 3 },
    { label: "City Premium", icon: building, test: (l) => /westlands|kilimani|lavington|kileleshwa/i.test(l.estate) },
  ],
};

const range = (label: string, min: number, max: number): PriceRange => ({ label, min, max });
const prices: Record<Exclude<Segment, "Services">, PriceRange[]> = {
  Rentals: [range("Under 20K", 0, 20000), range("20K – 40K", 20000, 40000), range("40K – 70K", 40000, 70000), range("70K+", 70000, Infinity)],
  "Short Stays": [
    range("Under 3K/night", 0, 3000),
    range("3K – 6K/night", 3000, 6000),
    range("6K – 12K/night", 6000, 12000),
    range("12K+/night", 12000, Infinity),
  ],
  "Business Spaces": [range("Under 50K", 0, 50000), range("50K – 150K", 50000, 150000), range("150K – 400K", 150000, 400000), range("400K+", 400000, Infinity)],
  "Corporate Stay": [range("Under 100K", 0, 100000), range("100K – 250K", 100000, 250000), range("250K – 500K", 250000, 500000), range("500K+", 500000, Infinity)],
};

export const exploreServiceCategories: { label: string; icon: ExploreIcon }[] = [
  { label: "Movers", icon: { sf: "truck.box", android: "local_shipping" } },
  { label: "Plumbers", icon: { sf: "wrench" } },
  { label: "Cleaners", icon: { sf: "sparkles" } },
  { label: "Electricians", icon: { sf: "bolt" } },
  { label: "Security", icon: { sf: "shield" } },
  { label: "Painters", icon: { sf: "paintbrush" } },
  { label: OTHER_SERVICES, icon: { sf: "shippingbox" } },
];

export function categoriesFor(segment: Segment): ExploreCategory[] {
  return segment === "Services" ? [] : categories[segment];
}

export function priceRangesFor(segment: Segment): PriceRange[] {
  return segment === "Services" ? [] : prices[segment];
}

export function categoryHeading(segment: Segment): string {
  if (segment === "Business Spaces") return "Space Type";
  if (segment === "Corporate Stay") return "Premium Categories";
  if (segment === "Short Stays") return "Stay Type";
  return "Property Type";
}

export function inExploreSegment(l: Listing, segment: Segment): boolean {
  if (segment === "Rentals") return l.type === "rental" && !l.corporate;
  if (segment === "Short Stays") return l.type === "shortstay" && !l.corporate;
  if (segment === "Business Spaces") return l.type === "commercial";
  if (segment === "Corporate Stay") return !!l.corporate;
  return false;
}

/** What is picked on Explore; an empty string means "not picked". */
export interface ExplorePick {
  segment: Segment;
  category: string;
  price: string;
  area: string;
  service: string;
  query: string;
}

export function exploreHomes(all: Listing[], pick: ExplorePick): Listing[] {
  const category = categoriesFor(pick.segment).find((c) => c.label === pick.category);
  const price = priceRangesFor(pick.segment).find((p) => p.label === pick.price);
  const q = pick.query.trim().toLowerCase();
  return all.filter(
    (l) =>
      inExploreSegment(l, pick.segment) &&
      (!category || category.test(l)) &&
      (!price || (l.price >= price.min && l.price < price.max)) &&
      (!pick.area || l.estate === pick.area) &&
      (!q || l.title.toLowerCase().includes(q) || l.estate.toLowerCase().includes(q) || l.nearbyLandmarks.some((x) => x.toLowerCase().includes(q))),
  );
}

export function exploreProviders(all: ServiceProvider[], pick: Pick<ExplorePick, "service" | "query">): ServiceProvider[] {
  const q = pick.query.trim().toLowerCase();
  return all.filter(
    (s) =>
      (!pick.service || s.category === pick.service) &&
      (!q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.subServices ?? []).some((x) => x.toLowerCase().includes(q)) ||
        s.areaServed.toLowerCase().includes(q)),
  );
}

/** The results title, in the website's order of preference. */
export function exploreLabel(pick: ExplorePick): string {
  return pick.category || pick.price || pick.area || pick.service || "Search Results";
}

export function foundLine(count: number, services: boolean): string {
  if (services) return `${count} ${count === 1 ? "provider" : "providers"} found`;
  return `${count} ${count === 1 ? "property" : "properties"} found`;
}

export function hasPick(pick: ExplorePick): boolean {
  return !!(pick.category || pick.price || pick.area || pick.service);
}
