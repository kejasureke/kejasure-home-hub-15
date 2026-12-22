import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { limitMessage, ListingDraft, MyListing, toMyListing, toRow, unitFor } from "@/lib/api-schemas/listing";

export const Route = createFileRoute("/api/public/my-listings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyListings",
        output: z.object({ listings: z.array(MyListing) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("listings")
            .select("*, listing_images(id, url, sort_order)")
            .eq("owner_id", userId)
            .neq("status", "archived")
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(200);
          if (error) throw error;
          const paths = data.flatMap((l) => (l.listing_images ?? []).map((image) => image.url)).filter((path) => !/^https?:\/\//.test(path));
          const signed = new Map<string, string>();
          if (paths.length > 0) {
            const { data: urls } = await supabase.storage.from("listing-media").createSignedUrls(paths, 60 * 60 * 6);
            for (const url of urls ?? []) if (url.path && url.signedUrl) signed.set(url.path, url.signedUrl);
          }
          return { listings: data.map((l) => toMyListing(l, signed)) };
        },
      }),
      apiPost({
        name: "createMyListing",
        input: ListingDraft,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("listings")
            .insert({ ...toRow(input), segment: input.segment, price_unit: unitFor(input.segment), title: input.title, price_kes: input.priceKes, owner_id: userId, status: "active" })
            .select("id")
            .single();
          if (error) {
            const limit = limitMessage(error.message);
            if (limit) throw apiError(409, limit);
            throw error;
          }
          return { id: data.id };
        },
      }),
    ),
  },
});
