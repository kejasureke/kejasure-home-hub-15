import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { bookingRuleMessage } from "@/lib/api-schemas/booking";

export const Route = createFileRoute("/api/public/requests/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "answerRequest",
        input: z.object({ id: z.uuid(), status: z.enum(["accepted", "declined", "completed"]) }),
        output: z.object({ id: z.uuid(), status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          // Only the provider the request was sent to may answer it; the booking rules decide the rest.
          const { data, error } = await supabase
            .from("bookings")
            .update({ status: input.status })
            .eq("id", input.id)
            .eq("host_id", userId)
            .select("id, status")
            .maybeSingle();
          if (error) {
            if (error.code === "P0001" || /^[A-Z_]+:/.test(error.message)) throw apiError(409, bookingRuleMessage(error.message));
            throw error;
          }
          if (!data) throw apiError(404, "This request is no longer open.");
          return { id: data.id, status: String(data.status) };
        },
      }),
    ),
  },
});
