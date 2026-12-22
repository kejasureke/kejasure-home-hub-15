import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

export const segments = ["Rentals", "Short Stays", "Business Spaces", "Corporate Stay", "Services"] as const;
export type Segment = (typeof segments)[number];

export interface Filters {
  minPrice: number;
  maxPrice: number;
  bedrooms: number[];
  amenities: string[];
  verified: boolean;
  smileIdVerified: boolean;
  furnished: boolean;
  petFriendly: boolean;
  sortBy: string;
  commercialTypes: string[];
  minSqft: number;
  maxSqft: number;
}

export const NO_MAX_PRICE = 500000;
export const NO_MAX_SQFT = 100000;

export const defaultFilters: Filters = {
  minPrice: 0,
  maxPrice: NO_MAX_PRICE,
  bedrooms: [],
  amenities: [],
  verified: false,
  smileIdVerified: false,
  furnished: false,
  petFriendly: false,
  sortBy: "featured",
  commercialTypes: [],
  minSqft: 0,
  maxSqft: NO_MAX_SQFT,
};

/** What the Home screen and the screens it opens (filters, location, campus) share; kept on this phone. */
export interface HomeState {
  segment: Segment;
  filters: Filters;
  county: string;
  estate: string;
  campus: string;
  recentIds: { id: string; at: number }[];
  recentQueries: string[];
}

const KEY = "kejasure.home";
let state: HomeState = {
  segment: "Rentals",
  filters: defaultFilters,
  county: "",
  estate: "",
  campus: "",
  recentIds: [],
  recentQueries: [],
};
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<HomeState>;
      state = {
        ...state,
        segment: segments.includes(saved.segment as Segment) ? (saved.segment as Segment) : state.segment,
        recentIds: Array.isArray(saved.recentIds) ? saved.recentIds : [],
        recentQueries: Array.isArray(saved.recentQueries) ? saved.recentQueries : [],
      };
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
}

export function setHome(patch: Partial<HomeState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
  // Filters and location start fresh each launch, as on the website; the tab, recents and searches are remembered.
  const { segment, recentIds, recentQueries } = state;
  void AsyncStorage.setItem(KEY, JSON.stringify({ segment, recentIds, recentQueries }));
}

export function useHome(): HomeState {
  return useSyncExternalStore(
    (listener) => {
      load();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
    () => state,
  );
}

export function addRecentHome(id: string) {
  setHome({ recentIds: [{ id, at: Date.now() }, ...state.recentIds.filter((r) => r.id !== id)].slice(0, 10) });
}

export function commitQuery(query: string) {
  const q = query.trim();
  if (!q) return;
  setHome({ recentQueries: [q, ...state.recentQueries.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5) });
}

export function removeQuery(query: string) {
  setHome({ recentQueries: state.recentQueries.filter((x) => x !== query) });
}

export function activeFilterCount(home: Pick<HomeState, "filters" | "county">, commCategory: string): number {
  const f = home.filters;
  return [
    commCategory !== "All",
    !!home.county,
    f.bedrooms.length > 0,
    f.amenities.length > 0,
    f.commercialTypes.length > 0,
    f.verified,
    f.furnished,
    f.petFriendly,
    f.minPrice > 0 || f.maxPrice < NO_MAX_PRICE,
    f.minSqft > 0 || f.maxSqft < NO_MAX_SQFT,
  ].filter(Boolean).length;
}

/** "5 minutes ago", as the website's Recently Viewed cards say it. */
export function relativeTime(at: number, now = Date.now()): string {
  const minutes = Math.floor((now - at) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
