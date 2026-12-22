import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const Service = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.string(),
  areaServed: z.string(),
  description: z.string(),
  priceKes: z.number(),
  busyNow: z.boolean(),
  jobCapacity: z.number(),
  verified: z.boolean(),
  /** silver, gold or hotdeal while a boost is running. */
  boostKind: z.string().nullable(),
  subServices: z.array(z.string()),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
});

export const Route = createFileRoute("/api/public/services")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLiveServices",
        public: true,
        output: z.object({ services: z.array(Service) }),
        handler: async ({ supabase, userId }) => {
          const blocked = new Set<string>();
          if (userId) {
            const { data: blocks } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId);
            for (const row of blocks ?? []) blocked.add(row.blocked_id);
          }
          const { data, error } = await supabase
            .from("listings")
            .select("id, owner_id, title, subcategory, estate, county, description, price_kes, busy_until, job_capacity, verification, boost_kind, boost_expires_at, rules, lat, lng")
            .eq("status", "active")
            .eq("segment", "service")
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(100);
          if (error) throw error;
          const now = Date.now();
          return {
            services: data
              .filter((l) => !blocked.has(l.owner_id))
              .map((l) => {
                const rules = (l.rules ?? {}) as Record<string, unknown>;
                const sub = rules["subServices"];
                const lat = Number(l.lat);
                const lng = Number(l.lng);
                return {
                  id: l.id,
                  name: l.title,
                  category: l.subcategory ?? "Other Services",
                  areaServed: [l.estate, l.county].filter(Boolean).join(", "),
                  description: l.description ?? "",
                  priceKes: Number(l.price_kes) || 0,
                  busyNow: !!l.busy_until && new Date(l.busy_until).getTime() > now,
                  jobCapacity: l.job_capacity,
                  verified: l.verification === "verified",
                  boostKind: !!l.boost_expires_at && new Date(l.boost_expires_at).getTime() > now ? String(l.boost_kind ?? "silver") : null,
                  subServices: Array.isArray(sub) ? sub.filter((s): s is string => typeof s === "string") : [],
                  lat: l.lat !== null && Number.isFinite(lat) ? lat : null,
                  lng: l.lng !== null && Number.isFinite(lng) ? lng : null,
                };
              }),
          };
        },
      }),
    ),
  },
});
