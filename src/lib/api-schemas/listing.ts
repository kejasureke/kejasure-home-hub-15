import { z } from "zod/v4";

/** What a provider fills in to publish a listing from the phone. */
export const ListingDraft = z.object({
  segment: z.enum(["rental", "short_stay", "commercial", "corporate", "service"]),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(4000),
  priceKes: z.number().int().min(0).max(100_000_000),
  bedrooms: z.number().int().min(0).max(20),
  bathrooms: z.number().int().min(0).max(20),
  county: z.string().trim().max(80),
  subcounty: z.string().trim().max(80),
  estate: z.string().trim().max(80),
  landmark: z.string().trim().max(120).nullable(),
  /** Services: the category; homes: the kind of home (bedsitter, office…). */
  subcategory: z.string().trim().max(80).nullable(),
  amenities: z.array(z.string().trim().min(1).max(60)).max(60),
  furnished: z.boolean(),
  petFriendly: z.boolean(),
  /** Rentals only: a shared house looking for roommates. */
  shared: z.boolean(),
  /** Rentals only: the campus this home is good for students near. */
  campus: z.string().trim().max(120).nullable(),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
});
export type ListingDraft = z.infer<typeof ListingDraft>;

export const MyListing = ListingDraft.extend({
  id: z.uuid(),
  /** draft, active, rented or rejected. */
  status: z.string(),
  takenAt: z.string().nullable(),
  confirmedAt: z.string().nullable(),
  busyUntil: z.string().nullable(),
  jobCapacity: z.number(),
  verified: z.boolean(),
  views: z.number(),
  photos: z.array(z.object({ id: z.uuid(), url: z.string() })),
});

type Rules = Record<string, unknown>;
const asRules = (value: unknown): Rules => (value && typeof value === "object" && !Array.isArray(value) ? (value as Rules) : {});
export const unitFor = (segment: string) => (segment === "short_stay" ? "night" : segment === "service" ? "job" : "month") as "night" | "job" | "month";

interface Stored {
  segment: string;
  rules: unknown;
}

/** The stored row for a draft; a partial draft keeps the other settings the listing already has. */
export function toRow(draft: { [K in keyof ListingDraft]?: ListingDraft[K] | undefined }, current?: Stored) {
  const segment = draft.segment ?? current?.segment;
  const rules = { ...asRules(current?.rules) };
  if (draft.furnished !== undefined) rules["furnished"] = draft.furnished;
  if (draft.petFriendly !== undefined) rules["petFriendly"] = draft.petFriendly;
  // Shared houses and student homes exist for rentals only.
  if (segment === "rental") {
    if (draft.shared !== undefined) rules["shared"] = draft.shared;
    if (draft.campus !== undefined) rules["campus"] = draft.campus;
  } else {
    delete rules["shared"];
    delete rules["campus"];
  }
  return {
    ...(draft.segment !== undefined ? { segment: draft.segment, price_unit: unitFor(draft.segment) } : {}),
    ...(draft.title !== undefined ? { title: draft.title } : {}),
    ...(draft.description !== undefined ? { description: draft.description } : {}),
    ...(draft.priceKes !== undefined ? { price_kes: draft.priceKes } : {}),
    ...(draft.bedrooms !== undefined ? { bedrooms: draft.bedrooms } : {}),
    ...(draft.bathrooms !== undefined ? { bathrooms: draft.bathrooms } : {}),
    ...(draft.county !== undefined ? { county: draft.county } : {}),
    ...(draft.subcounty !== undefined ? { subcounty: draft.subcounty } : {}),
    ...(draft.estate !== undefined ? { estate: draft.estate } : {}),
    ...(draft.landmark !== undefined ? { landmark: draft.landmark } : {}),
    ...(draft.subcategory !== undefined ? { subcategory: draft.subcategory } : {}),
    ...(draft.amenities !== undefined ? { amenities: draft.amenities } : {}),
    ...(draft.lat !== undefined ? { lat: draft.lat } : {}),
    ...(draft.lng !== undefined ? { lng: draft.lng } : {}),
    rules: rules as Record<string, boolean | string | null>,
  };
}

interface Row {
  id: string;
  segment: string;
  status: string;
  title: string;
  description: string | null;
  price_kes: number;
  bedrooms: number | null;
  bathrooms: number | null;
  county: string | null;
  subcounty: string | null;
  estate: string | null;
  landmark: string | null;
  subcategory: string | null;
  amenities: unknown;
  rules: unknown;
  lat: number | null;
  lng: number | null;
  taken_at: string | null;
  availability_confirmed_at: string | null;
  busy_until: string | null;
  job_capacity: number;
  verification: string;
  view_count: number;
  listing_images: { id: string; url: string; sort_order: number }[] | null;
}

export function toMyListing(l: Row, signed: Map<string, string>): z.infer<typeof MyListing> {
  const rules = asRules(l.rules);
  const segment = ListingDraft.shape.segment.safeParse(l.segment);
  return {
    id: l.id,
    segment: segment.success ? segment.data : "rental",
    status: l.status,
    title: l.title,
    description: l.description ?? "",
    priceKes: Math.round(Number(l.price_kes) || 0),
    bedrooms: l.bedrooms ?? 0,
    bathrooms: l.bathrooms ?? 0,
    county: l.county ?? "",
    subcounty: l.subcounty ?? "",
    estate: l.estate ?? "",
    landmark: l.landmark,
    subcategory: l.subcategory,
    amenities: Array.isArray(l.amenities) ? l.amenities.filter((a): a is string => typeof a === "string") : [],
    furnished: rules["furnished"] === true,
    petFriendly: rules["petFriendly"] === true,
    shared: rules["shared"] === true,
    campus: typeof rules["campus"] === "string" ? rules["campus"] : null,
    lat: l.lat === null ? null : Number(l.lat),
    lng: l.lng === null ? null : Number(l.lng),
    takenAt: l.taken_at,
    confirmedAt: l.availability_confirmed_at,
    busyUntil: l.busy_until,
    jobCapacity: l.job_capacity,
    verified: l.verification === "verified",
    views: l.view_count,
    photos: [...(l.listing_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((image) => ({ id: image.id, url: signed.get(image.url) ?? (/^https?:\/\//.test(image.url) ? image.url : "") }))
      .filter((photo) => photo.url !== ""),
  };
}

/** The plan's active-listing limit, said without a price: plans are bought in the phone app's store screen. */
export function limitMessage(message: string | undefined): string | null {
  const match = /LISTING_LIMIT:([^:]+):(\d+)/.exec(message ?? "");
  if (!match) return null;
  const cap = Number(match[2]);
  return `Your ${match[1]} plan allows ${cap} active listing${cap === 1 ? "" : "s"}. Mark another listing taken first.`;
}
