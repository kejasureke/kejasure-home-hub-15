import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlockedPeople",
        output: z.object({ blocks: z.array(z.object({ id: z.uuid(), blockedAt: z.string() })) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("user_blocks")
            .select("blocked_id, created_at")
            .eq("blocker_id", userId)
            .order("created_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          return { blocks: data.map((row) => ({ id: row.blocked_id, blockedAt: new Date(row.created_at).toISOString() })) };
        },
      }),
      apiPost({
        name: "blockListingOwner",
        input: z.object({ listingId: z.uuid() }),
        output: z.object({ blocked: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data: listing, error: readError } = await supabase.from("listings").select("owner_id").eq("id", input.listingId).maybeSingle();
          if (readError) throw readError;
          if (!listing) throw apiError(404, "This listing is no longer available.");
          if (listing.owner_id === userId) throw apiError(400, "You can't block yourself.");
          const { error } = await supabase.from("user_blocks").upsert({ blocker_id: userId, blocked_id: listing.owner_id }, { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true });
          if (error) throw error;
          return { blocked: true as const };
        },
      }),
    ),
  },
});
