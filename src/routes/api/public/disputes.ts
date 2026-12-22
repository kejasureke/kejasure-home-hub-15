import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Dispute = z.object({
  id: z.uuid(),
  category: z.string(),
  description: z.string().nullable(),
  /** open, reviewing, resolved or closed. */
  status: z.string(),
  resolution: z.string().nullable(),
  /** viewing, short_stay or service. */
  bookingType: z.string().nullable(),
  listingTitle: z.string().nullable(),
  estate: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const Route = createFileRoute("/api/public/disputes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyDisputes",
        output: z.object({ disputes: z.array(Dispute) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("disputes")
            .select("id, category, description, status, resolution, created_at, bookings(type, listings(title, estate))")
            .eq("opener_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(100);
          if (error) throw error;
          return {
            disputes: data.map((row) => ({
              id: row.id,
              category: row.category,
              description: row.description,
              status: String(row.status),
              resolution: row.resolution,
              bookingType: row.bookings?.type ? String(row.bookings.type) : null,
              listingTitle: row.bookings?.listings?.title ?? null,
              estate: row.bookings?.listings?.estate ?? null,
              createdAt: new Date(row.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "openDispute",
        input: z.object({
          bookingId: z.uuid(),
          category: z.string().trim().min(2).max(40),
          description: z.string().trim().max(2000).optional(),
        }),
        output: z.object({ id: z.uuid(), status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          // A dispute is always about a booking the caller took part in; the lookup only returns those.
          const { data: booking, error: lookup } = await supabase.from("bookings").select("id").eq("id", input.bookingId).maybeSingle();
          if (lookup) throw lookup;
          if (!booking) throw apiError(404, "That booking could not be found.");
          const { data, error } = await supabase
            .from("disputes")
            .insert({ booking_id: input.bookingId, opener_id: userId, category: input.category, description: input.description || null })
            .select("id, status")
            .single();
          if (error) throw error;
          return { id: data.id, status: String(data.status) };
        },
      }),
    ),
  },
});
