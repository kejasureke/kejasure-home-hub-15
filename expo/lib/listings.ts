type ImageSourcePropType = number;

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

export const listings: Listing[] = sampleListings;

export function findListing(id: string): Listing | undefined {
  return listings.find((l) => l.id === id);
}

/** KES 85,000 — grouped the way rent is said. */
export function formatKes(amount: number): string {
  return `KES ${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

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
      (q === "" || [l.title, l.estate, l.subcounty, l.county].some((field) => field.toLowerCase().includes(q))),
  );
}
