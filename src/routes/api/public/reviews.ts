import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Review = z.object({ id: z.uuid(), rating: z.number(), body: z.string(), createdAt: z.string(), mine: z.boolean() });

export const Route = createFileRoute("/api/public/reviews")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listListingReviews",
        input: z.object({ listingId: z.uuid() }),
        output: z.object({ reviews: z.array(Review), average: z.number().nullable(), canReview: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const [reviews, booking] = await Promise.all([
            supabase
              .from("reviews")
              .select("id, rating, body, created_at, reviewer_id")
              .eq("target_type", "listing")
              .eq("target_id", input.listingId)
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(50),
            supabase.from("bookings").select("id").eq("listing_id", input.listingId).eq("guest_id", userId).in("status", ["accepted", "completed"]).limit(1),
          ]);
          if (reviews.error) throw reviews.error;
          const rows = reviews.data;
          return {
            reviews: rows.map((row) => ({
              id: row.id,
              rating: row.rating,
              body: row.body ?? "",
              createdAt: new Date(row.created_at).toISOString(),
              mine: row.reviewer_id === userId,
            })),
            average: rows.length > 0 ? Math.round((rows.reduce((sum, row) => sum + row.rating, 0) / rows.length) * 10) / 10 : null,
            canReview: (booking.data ?? []).length > 0 && !rows.some((row) => row.reviewer_id === userId),
          };
        },
      }),
      apiPost({
        name: "createListingReview",
        input: z.object({ listingId: z.uuid(), rating: z.number().int().min(1).max(5), body: z.string().trim().max(1000) }),
        output: Review,
        handler: async ({ input, supabase, userId }) => {
          // A review needs a real visit: only someone whose request for this listing was accepted may write one, once.
          const { data: booking } = await supabase.from("bookings").select("id").eq("listing_id", input.listingId).eq("guest_id", userId).in("status", ["accepted", "completed"]).limit(1);
          if (!booking || booking.length === 0) throw apiError(403, "You can review a listing after your request for it is accepted.");
          const { data: mine } = await supabase.from("reviews").select("id").eq("target_type", "listing").eq("target_id", input.listingId).eq("reviewer_id", userId).limit(1);
          if (mine && mine.length > 0) throw apiError(409, "You have already reviewed this listing.");
          const { data, error } = await supabase
            .from("reviews")
            .insert({ reviewer_id: userId, target_type: "listing", target_id: input.listingId, rating: input.rating, body: input.body || null })
            .select("id, rating, body, created_at")
            .single();
          if (error) throw error;
          return { id: data.id, rating: data.rating, body: data.body ?? "", createdAt: new Date(data.created_at).toISOString(), mine: true };
        },
      }),
    ),
  },
});
