type ImageSourcePropType = number;
type PhotoSource = ImageSourcePropType | { uri: string };

import { useEffect, useSyncExternalStore } from "react";

import { listLiveHomes, type ListLiveHomesOutput } from "./api.gen";

import { homeExtras } from "./sample-extras";
import { sampleListings } from "./sample-listings";

export type ListingKind = "rental" | "shortstay" | "commercial";

export interface Listing {
  id: string;
  title: string;
  type: ListingKind;
  county: string;
  subcounty: string;
  estate: string;
  price: number;
  priceUnit: string;
  bedrooms: number;
  bathrooms: number;
  images: string[];
  verified: boolean;
  featured: boolean;
  available: boolean;
  amenities: string[];
  nearbyLandmarks: string[];
  description: string;
  deposit?: number;
  furnished?: boolean;
  petFriendly?: boolean;
  size?: string;
  sharedRoom?: boolean;
  stayRules?: string[];
  commercialType?: string;
  sizeSqft?: string;
  boostKind?: "silver" | "gold" | "hotdeal";
  takenAt?: string;
  campus?: string;
  rating?: number;
  reviewCount?: number;
  /** Corporate and expat housing: listed under Corporate Stay, not Rentals or Short Stays. */
  corporate?: boolean;
  lat?: number;
  lng?: number;
  floor?: string;
  landlordResponseTime?: string;
  moveInDate?: string;
}

const photos: Record<string, ImageSourcePropType> = {
  "apartment-living-room-hd.jpg": require("../assets/listings/apartment-living-room-hd.jpg"),
  "apartment-pool-hd.jpg": require("../assets/listings/apartment-pool-hd.jpg"),
  "furnished-studio-hd.jpg": require("../assets/listings/furnished-studio-hd.jpg"),
  "rooftop-terrace-hd.jpg": require("../assets/listings/rooftop-terrace-hd.jpg"),
};

const fallbackPhoto: ImageSourcePropType = require("../assets/listings/apartment-living-room-hd.jpg");

/** A bundled example photo by name, or a live home's own photo by its address. */
export function photoSource(name: string | undefined): PhotoSource {
  if (name && /^https?:\/\//.test(name)) return { uri: name };
  return (name ? photos[name] : undefined) ?? fallbackPhoto;
}

const examples: Listing[] = sampleListings.map((l) => ({ ...l, ...homeExtras[l.id] }));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A home is live, and can receive real requests, only when a provider published it from an account. */
export function isLiveId(id: string): boolean {
  return UUID.test(id);
}

type LiveHome = ListLiveHomesOutput["homes"][number];

function fromLive(home: LiveHome): Listing | undefined {
  const type: ListingKind | undefined =
    home.segment === "short_stay" ? "shortstay" : home.segment === "commercial" ? "commercial" : home.segment === "rental" || home.segment === "corporate" ? "rental" : undefined;
  if (!type) return undefined;
  const boostKind = home.boostKind === "silver" || home.boostKind === "gold" || home.boostKind === "hotdeal" ? home.boostKind : undefined;
  return {
    id: home.id,
    title: home.title,
    type,
    corporate: home.segment === "corporate",
    county: home.county,
    subcounty: home.subcounty,
    estate: home.estate,
    price: home.priceKes,
    priceUnit: home.priceUnit === "night" ? "/night" : "/mo",
    bedrooms: home.bedrooms,
    bathrooms: home.bathrooms,
    images: home.images,
    verified: home.verified,
    featured: boostKind === "gold",
    boostKind,
    available: home.available,
    takenAt: home.takenAt ?? undefined,
    amenities: home.amenities,
    nearbyLandmarks: home.landmark ? [home.landmark] : [],
    description: home.description,
    furnished: home.furnished,
    petFriendly: home.petFriendly,
    sharedRoom: home.shared,
    campus: home.campus ?? undefined,
    lat: home.lat ?? undefined,
    lng: home.lng ?? undefined,
  };
}

// Live homes come first, then the website's examples, as on the website.
let all: Listing[] = examples;
let asked = false;
const listeners = new Set<() => void>();

/** Reads the published homes again; the examples stay when they cannot be reached. */
export function refreshLiveHomes(): Promise<void> {
  return listLiveHomes()
    .then(({ homes }) => {
      const live = homes.map(fromLive).filter((home): home is Listing => home !== undefined);
      all = [...live, ...examples];
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const read = () => all;

/** Every home the app can show: published ones first, then the examples. */
export function useListings(): Listing[] {
  useEffect(() => {
    if (asked) return;
    asked = true;
    void refreshLiveHomes();
  }, []);
  return useSyncExternalStore(subscribe, read, read);
}

export function findListing(id: string): Listing | undefined {
  return all.find((l) => l.id === id);
}

export function useListing(id: string | undefined): Listing | undefined {
  return useListings().find((l) => l.id === id);
}

export { formatKes } from "./money";

export function priceUnitLabel(unit: string): string {
  return unit === "/night" ? "a night" : "a month";
}

export function placeLabel(l: Listing): string {
  return l.estate && l.estate !== l.county ? `${l.estate}, ${l.county}` : l.county;
}

export function searchListings(kind: ListingKind, query: string): Listing[] {
  const q = query.trim().toLowerCase();
  return all.filter(
    (l) =>
      l.type === kind &&
      !l.corporate &&
      (q === "" || [l.title, l.estate, l.subcounty, l.county].some((field) => field.toLowerCase().includes(q))),
  );
}

/** KES 65K — the short form the small rail cards use. */
export function formatKesShort(amount: number): string {
  return `KES ${(amount / 1000).toFixed(0)}K`;
}
