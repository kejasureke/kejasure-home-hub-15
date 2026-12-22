import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Alert = z.object({
  id: z.uuid(),
  /** rental, shortstay, commercial, corporate or any. */
  segment: z.string(),
  /** Empty means anywhere. */
  county: z.string(),
  estate: z.string(),
  /** 0 means any. */
  bedrooms: z.number(),
  /** 0 means no limit. */
  maxPrice: z.number(),
  createdAt: z.string(),
});
const MAX_ALERTS = 20;

export const Route = createFileRoute("/api/public/alerts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listListingAlerts",
        output: z.object({ alerts: z.array(Alert) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("listing_alerts")
            .select("id, segment, county, estate, bedrooms, max_price, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(MAX_ALERTS);
          if (error) throw error;
          return {
            alerts: data.map((row) => ({
              id: row.id,
              segment: row.segment,
              county: row.county,
              estate: row.estate,
              bedrooms: row.bedrooms,
              maxPrice: Number(row.max_price) || 0,
              createdAt: new Date(row.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "createListingAlert",
        input: z.object({
          segment: z.enum(["rental", "shortstay", "commercial", "corporate", "any"]),
          county: z.string().trim().max(80),
          estate: z.string().trim().max(80),
          bedrooms: z.number().int().min(0).max(10),
          maxPrice: z.number().int().min(0).max(100_000_000),
        }),
        output: Alert,
        handler: async ({ input, supabase, userId }) => {
          const { count } = await supabase.from("listing_alerts").select("id", { count: "exact", head: true }).eq("user_id", userId);
          if ((count ?? 0) >= MAX_ALERTS) throw apiError(409, `You can keep up to ${MAX_ALERTS} alerts. Remove one first.`);
          const { data, error } = await supabase
            .from("listing_alerts")
            .insert({ user_id: userId, segment: input.segment, county: input.county, estate: input.estate, bedrooms: input.bedrooms, max_price: input.maxPrice })
            .select("id, segment, county, estate, bedrooms, max_price, created_at")
            .single();
          if (error) throw error;
          return {
            id: data.id,
            segment: data.segment,
            county: data.county,
            estate: data.estate,
            bedrooms: data.bedrooms,
            maxPrice: Number(data.max_price) || 0,
            createdAt: new Date(data.created_at).toISOString(),
          };
        },
      }),
    ),
  },
});
