import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const Home = z.object({
  id: z.uuid(),
  title: z.string(),
  /** rental, short_stay, commercial or corporate. */
  segment: z.string(),
  county: z.string(),
  subcounty: z.string(),
  estate: z.string(),
  priceKes: z.number(),
  /** month, night, sqft, job or hour. */
  priceUnit: z.string(),
  bedrooms: z.number(),
  bathrooms: z.number(),
  images: z.array(z.string()),
  verified: z.boolean(),
  /** silver, gold or hotdeal while a boost is running. */
  boostKind: z.string().nullable(),
  available: z.boolean(),
  takenAt: z.string().nullable(),
  amenities: z.array(z.string()),
  landmark: z.string().nullable(),
  description: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  furnished: z.boolean(),
  petFriendly: z.boolean(),
  shared: z.boolean(),
  campus: z.string().nullable(),
});

// A home marked as taken stays visible with its "Taken" badge for three days.
const TAKEN_VISIBLE_MS = 3 * 24 * 60 * 60 * 1000;

export const Route = createFileRoute("/api/public/homes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLiveHomes",
        public: true,
        output: z.object({ homes: z.array(Home) }),
        handler: async ({ supabase, userId }) => {
          // Someone signed in never sees the homes of people they blocked.
          const blocked = new Set<string>();
          if (userId) {
            const { data: blocks } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId);
            for (const row of blocks ?? []) blocked.add(row.blocked_id);
          }
          const { data, error } = await supabase
            .from("listings")
            .select("*, listing_images(url, sort_order)")
            .in("status", ["active", "rented"])
            .neq("segment", "service")
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(100);
          if (error) throw error;
          const now = Date.now();
          const rows = data.filter((l) => !blocked.has(l.owner_id)).filter((l) => l.status === "active" || (!!l.taken_at && now - new Date(l.taken_at).getTime() < TAKEN_VISIBLE_MS));
          const paths = rows.flatMap((l) => (l.listing_images ?? []).map((image) => image.url)).filter((path) => !/^https?:\/\//.test(path));
          const signed = new Map<string, string>();
          if (paths.length > 0) {
            // Photos are private files that only signed-in people may read, but browsing is open to everyone: sign only the
            // photos of the rows the caller was allowed to list above.
            const { getAdmin } = await import("@/lib/cloud-services/rateLimit.server");
            const { data: urls } = await getAdmin().storage.from("listing-media").createSignedUrls(paths, 60 * 60 * 6);
            for (const url of urls ?? []) if (url.path && url.signedUrl) signed.set(url.path, url.signedUrl);
          }
          return {
            homes: rows.map((l) => {
              const rules = (l.rules ?? {}) as Record<string, unknown>;
              const boosted = !!l.boost_expires_at && new Date(l.boost_expires_at).getTime() > now;
              const lat = Number(l.lat);
              const lng = Number(l.lng);
              return {
                id: l.id,
                title: l.title,
                segment: String(l.segment),
                county: l.county ?? "",
                subcounty: l.subcounty ?? "",
                estate: l.estate ?? "",
                priceKes: Number(l.price_kes) || 0,
                priceUnit: String(l.price_unit),
                bedrooms: l.bedrooms ?? 0,
                bathrooms: l.bathrooms ?? 0,
                images: [...(l.listing_images ?? [])]
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((image) => signed.get(image.url) ?? (/^https?:\/\//.test(image.url) ? image.url : ""))
                  .filter(Boolean),
                verified: l.verification === "verified",
                boostKind: boosted ? String(l.boost_kind ?? "silver") : null,
                available: l.status === "active",
                takenAt: l.status === "rented" ? (l.taken_at ?? null) : null,
                amenities: Array.isArray(l.amenities) ? l.amenities.filter((a): a is string => typeof a === "string") : [],
                landmark: l.landmark ?? null,
                description: l.description ?? "",
                lat: l.lat !== null && Number.isFinite(lat) ? lat : null,
                lng: l.lng !== null && Number.isFinite(lng) ? lng : null,
                furnished: rules["furnished"] === true,
                petFriendly: rules["petFriendly"] === true,
                shared: rules["shared"] === true,
                campus: typeof rules["campus"] === "string" ? rules["campus"] : null,
              };
            }),
          };
        },
      }),
    ),
  },
});
