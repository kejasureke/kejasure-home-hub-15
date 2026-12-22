import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { limitMessage, ListingDraft, toRow } from "@/lib/api-schemas/listing";

const Change = ListingDraft.partial().extend({
  id: z.uuid(),
  /** active = available again, rented = taken, archived = removed from the provider's list. */
  status: z.enum(["active", "rented", "archived"]).optional(),
  /** True records "still available" for today. */
  confirmAvailable: z.boolean().optional(),
  /** Services: shown as busy until this time; null clears it. */
  busyUntil: z.iso.datetime({ offset: true }).nullable().optional(),
  /** Services: jobs taken at the same time slot. */
  jobCapacity: z.number().int().min(1).max(10).optional(),
});

export const Route = createFileRoute("/api/public/my-listings/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateMyListing",
        input: Change,
        output: z.object({ id: z.uuid(), status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const { id, status, confirmAvailable, busyUntil, jobCapacity, ...draft } = input;
          const { data: current, error: readError } = await supabase
            .from("listings")
            .select("segment, title, description, price_kes, bedrooms, bathrooms, county, subcounty, estate, landmark, subcategory, amenities, rules, lat, lng")
            .eq("id", id)
            .eq("owner_id", userId)
            .maybeSingle();
          if (readError) throw readError;
          if (!current) throw apiError(404, "Listing not found");
          const patch = {
            ...(Object.keys(draft).length > 0 ? toRow(draft, current) : {}),
            ...(status !== undefined ? { status } : {}),
            ...(confirmAvailable ? { availability_confirmed_at: new Date().toISOString() } : {}),
            ...(busyUntil !== undefined ? { busy_until: busyUntil } : {}),
            ...(jobCapacity !== undefined ? { job_capacity: jobCapacity } : {}),
          };
          if (Object.keys(patch).length === 0) throw apiError(400, "Nothing to change.");
          const { data, error } = await supabase.from("listings").update(patch).eq("id", id).eq("owner_id", userId).select("id, status").maybeSingle();
          if (error) {
            const limit = limitMessage(error.message);
            if (limit) throw apiError(409, limit);
            if (error.code === "P0001") throw apiError(409, "This change isn't allowed for this listing right now.");
            throw error;
          }
          if (!data) throw apiError(404, "Listing not found");
          return { id: data.id, status: String(data.status) };
        },
      }),
    ),
  },
});
