import type { Filters, Segment } from "./home-state";
import { NO_MAX_SQFT } from "./home-state";
import type { Listing } from "./listings";
import { campusesFor } from "./rental-signals";
import type { ServiceProvider } from "./sample-services";

export const OTHER_SERVICES = "Other Services";

export function inSegment(l: Listing, segment: Segment): boolean {
  if (segment === "Rentals") return l.type === "rental" && !l.corporate;
  if (segment === "Short Stays") return l.type === "shortstay" && !l.corporate;
  if (segment === "Business Spaces") return l.type === "commercial";
  if (segment === "Corporate Stay") return !!l.corporate;
  return true;
}

export interface FeedQuery {
  segment: Segment;
  county: string;
  estate: string;
  search: string;
  filters: Filters;
  commCategory: string;
  huntMode: "all" | "shared" | "students";
  campus: string;
}

const boostRank = (x: { boostKind?: string }) => (x.boostKind === "gold" ? 3 : x.boostKind === "hotdeal" ? 2 : x.boostKind === "silver" ? 1 : 0);
const stable = <T,>(list: T[], compare: (a: T, b: T) => number) =>
  list
    .map((item, index) => ({ item, index }))
    .sort((x, y) => compare(x.item, y.item) || x.index - y.index)
    .map((x) => x.item);

/** The website's Home rules: match the tab, place, search and filters; then sort, boosts first, taken homes last. */
export function feedListings(all: Listing[], q: FeedQuery): Listing[] {
  const search = q.search.trim().toLowerCase();
  const f = q.filters;
  const sqft = (s?: string) => parseInt((s ?? "0").replace(/,/g, ""), 10) || 0;
  let result = all.filter((p) => {
    if (!inSegment(p, q.segment)) return false;
    if (q.county && p.county !== q.county) return false;
    if (q.estate && p.estate !== q.estate) return false;
    if (
      search &&
      !p.title.toLowerCase().includes(search) &&
      !p.estate.toLowerCase().includes(search) &&
      !p.nearbyLandmarks.some((l) => l.toLowerCase().includes(search))
    ) {
      return false;
    }
    if (p.price < f.minPrice || p.price > f.maxPrice) return false;
    if (f.bedrooms.length > 0 && !f.bedrooms.includes(p.bedrooms)) return false;
    if (!f.amenities.every((a) => p.amenities.includes(a))) return false;
    if ((f.verified || f.smileIdVerified) && !p.verified) return false;
    if (f.furnished && !p.furnished) return false;
    if (f.petFriendly && !p.petFriendly) return false;
    if (f.commercialTypes.length > 0 && !(p.commercialType && f.commercialTypes.includes(p.commercialType))) return false;
    if (q.commCategory !== "All" && p.commercialType !== q.commCategory) return false;
    const sized = f.minSqft > 0 || f.maxSqft < NO_MAX_SQFT;
    if (sized && p.sizeSqft && (sqft(p.sizeSqft) < f.minSqft || sqft(p.sizeSqft) > f.maxSqft)) return false;
    if (q.segment === "Rentals" && q.huntMode === "shared" && !p.sharedRoom) return false;
    if (q.segment === "Rentals" && q.huntMode === "students") {
      const near = campusesFor(p);
      if (q.campus ? !near.includes(q.campus) : near.length === 0) return false;
    }
    return true;
  });

  if (f.sortBy === "price-asc") result = stable(result, (a, b) => a.price - b.price);
  else if (f.sortBy === "price-desc") result = stable(result, (a, b) => b.price - a.price);
  else if (f.sortBy === "rating") result = stable(result, (a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  else if (f.sortBy === "featured") result = stable(result, (a, b) => Number(b.featured) - Number(a.featured));
  result = stable(result, (a, b) => boostRank(b) - boostRank(a));
  return [...result.filter((p) => !p.takenAt), ...result.filter((p) => p.takenAt)];
}

export type ServiceSort = "featured" | "rating" | "reviews";

export function feedServices(all: ServiceProvider[], category: string, other: string, sort: ServiceSort): ServiceProvider[] {
  let list =
    category === "All"
      ? [...all]
      : all.filter((s) => s.category === category && (category !== OTHER_SERVICES || other === "All" || (s.subServices ?? []).includes(other)));
  if (sort === "rating") list = stable(list, (a, b) => b.rating - a.rating);
  else if (sort === "reviews") list = stable(list, (a, b) => b.reviews - a.reviews);
  // Paid boosts stay on top; then providers who are free before busy ones.
  return stable(list, (a, b) => boostRank(b) - boostRank(a) || Number(!!a.busyNow) - Number(!!b.busyNow));
}

export const businessCategories = [
  { value: "All", icon: "🏢", label: "All" },
  { value: "shop", icon: "🏪", label: "Shop" },
  { value: "office", icon: "🏢", label: "Office" },
  { value: "godown", icon: "🏭", label: "Godown" },
  { value: "showroom", icon: "🏬", label: "Showroom" },
  { value: "clinic", icon: "🏥", label: "Clinic" },
  { value: "hotel", icon: "🏨", label: "Hotel" },
  { value: "restaurant", icon: "🍽️", label: "Restaurant" },
  { value: "salon", icon: "💇", label: "Salon" },
  { value: "pharmacy", icon: "💊", label: "Pharmacy" },
  { value: "gym", icon: "🏋️", label: "Gym" },
  { value: "school", icon: "🏫", label: "School" },
  { value: "church", icon: "⛪", label: "Church" },
  { value: "petrol_station", icon: "⛽", label: "Petrol" },
  { value: "bar", icon: "🍺", label: "Bar" },
  { value: "club", icon: "🎵", label: "Club" },
  { value: "supermarket", icon: "🛒", label: "Market" },
  { value: "hardware", icon: "🔧", label: "Hardware" },
  { value: "garage", icon: "🔩", label: "Garage" },
  { value: "studio", icon: "🎨", label: "Studio" },
  { value: "coworking", icon: "💻", label: "Co-Work" },
];

export const serviceCategories = [
  { value: "All", icon: "🔧", label: "All" },
  { value: "Movers", icon: "🚛", label: "Movers" },
  { value: "Cleaners", icon: "🧹", label: "Cleaners" },
  { value: "Electricians", icon: "⚡", label: "Electricians" },
  { value: "Plumbers", icon: "🔧", label: "Plumbers" },
  { value: "Internet Installers", icon: "📡", label: "Internet" },
  { value: "Security", icon: "🛡️", label: "Security" },
  { value: "Painters", icon: "🎨", label: "Painters" },
  { value: "Fumigators", icon: "🪲", label: "Fumigators" },
  { value: "Carpenters", icon: "🪚", label: "Carpenters" },
  { value: "Gardeners", icon: "🌿", label: "Gardeners" },
  { value: "AC Repair", icon: "❄️", label: "AC Repair" },
  { value: "Locksmiths", icon: "🔑", label: "Locksmiths" },
  { value: "Welders", icon: "🔥", label: "Welders" },
  { value: "Masons", icon: "🧱", label: "Masons" },
  { value: OTHER_SERVICES, icon: "📦", label: "Other" },
];

export const otherSubServices = [
  { value: "All", icon: "✨" },
  { value: "Gas Delivery", icon: "🔥" },
  { value: "Water Delivery", icon: "💧" },
  { value: "Food Delivery", icon: "🍲" },
  { value: "Grocery Delivery", icon: "🛒" },
  { value: "Parcels & Errands", icon: "📦" },
  { value: "Garbage Collection", icon: "♻️" },
];

/** The website's greeting and tagline for this hour; `seed` keeps one tagline per visit. */
export function greetingFor(hour: number, seed: number): { greeting: string; tagline: string } {
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const lines =
    hour < 6
      ? ["Up early? Catch the best deals 🌅", "Early bird gets the best keja 🐦", "Fresh listings just for you 🌄"]
      : hour < 12
        ? ["Start your day with fresh listings ☀️", "Morning vibes, new spaces 🏠", "Your dream keja awaits ✨"]
        : hour < 17
          ? ["Great spaces are waiting for you 🏡", "Afternoon hunt? Let's go! 🔍", "Perfect time to find your spot 📍"]
          : hour < 21
            ? ["Wind down with great listings 🌙", "Evening browsing, smart choices 🌆", "Relax and explore new spaces 🛋️"]
            : ["Browse listings before bed 🛏️", "Late-night deals are the best 🌜", "Can't sleep? Find your next keja 🏘️"];
  return { greeting, tagline: lines[seed % lines.length] ?? "" };
}
