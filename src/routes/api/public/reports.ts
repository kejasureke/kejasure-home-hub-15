import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportListing",
        input: z.object({ listingId: z.uuid(), reason: z.string().trim().min(2).max(80), notes: z.string().trim().max(1000).optional() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: listing, error: readError } = await supabase.from("listings").select("id, owner_id").eq("id", input.listingId).maybeSingle();
          if (readError) throw readError;
          if (!listing) throw apiError(404, "This listing is no longer available.");
          if (listing.owner_id === userId) throw apiError(400, "You can't report your own listing.");
          const { data, error } = await supabase
            .from("reports")
            .insert({ reporter_id: userId, target_type: "listing", target_id: input.listingId, reason: input.reason, notes: input.notes || null })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
