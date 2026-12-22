import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/bookings/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "cancelBooking",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid(), status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          // Only the person who sent a request can cancel it, and only while it is still open.
          const { data, error } = await supabase
            .from("bookings")
            .update({ status: "cancelled" })
            .eq("id", input.id)
            .eq("guest_id", userId)
            .in("status", ["requested", "accepted"])
            .select("id, status")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "This request is already closed.");
          return { id: data.id, status: String(data.status) };
        },
      }),
    ),
  },
});
