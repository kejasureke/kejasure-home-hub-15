type ImageSourcePropType = number;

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

export function photoSource(name: string | undefined): ImageSourcePropType {
  return (name ? photos[name] : undefined) ?? fallbackPhoto;
}

export const listings: Listing[] = sampleListings.map((l) => ({ ...l, ...homeExtras[l.id] }));

export function findListing(id: string): Listing | undefined {
  return listings.find((l) => l.id === id);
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
  return listings.filter(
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
