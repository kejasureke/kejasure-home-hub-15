import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch, apiPut } from "@/lib/api-route";
import { bookingRuleMessage, nightsBetween } from "@/lib/api-schemas/booking";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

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
      apiPut({
        name: "rescheduleBooking",
        input: z.object({ id: z.uuid(), checkIn: day, checkOut: day.optional(), time: z.string().trim().min(4).max(10).optional() }),
        output: z.object({ id: z.uuid(), checkIn: z.string().nullable(), checkOut: z.string().nullable(), totalKes: z.number().nullable(), time: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          // Only a request nobody has answered yet can move: an accepted one was agreed for its date.
          const { data: booking, error: lookup } = await supabase
            .from("bookings")
            .select("id, type, status, listings(price_kes)")
            .eq("id", input.id)
            .eq("guest_id", userId)
            .maybeSingle();
          if (lookup) throw lookup;
          if (!booking || booking.status !== "requested") throw apiError(409, "Only a request that is still waiting can be moved. Cancel it and send a new one.");
          if (input.checkIn < new Date().toISOString().slice(0, 10)) throw apiError(400, "Pick today or a later date.");
          const stay = booking.type === "short_stay";
          if (stay && (!input.checkOut || nightsBetween(input.checkIn, input.checkOut) < 1)) throw apiError(400, "Pick a check-out date after check-in.");
          if (!stay && !input.time) throw apiError(400, "Pick a time.");
          const totalKes = stay && input.checkOut ? Number(booking.listings?.price_kes ?? 0) * nightsBetween(input.checkIn, input.checkOut) : null;
          const { data, error } = await supabase
            .from("bookings")
            .update(
              stay
                ? { check_in: input.checkIn, check_out: input.checkOut ?? null, total_kes: totalKes }
                : { check_in: input.checkIn, message: `Preferred time: ${input.time}` },
            )
            .eq("id", input.id)
            .eq("guest_id", userId)
            .eq("status", "requested")
            .select("id, check_in, check_out, total_kes, message")
            .maybeSingle();
          if (error?.code === "P0001") throw apiError(409, bookingRuleMessage(error.message));
          if (error) throw error;
          if (!data) throw apiError(409, "This request was answered while you were changing it.");
          return {
            id: data.id,
            checkIn: data.check_in,
            checkOut: data.check_out,
            totalKes: data.total_kes === null ? null : Number(data.total_kes),
            time: /Preferred time: ([^\n]+)/.exec(data.message ?? "")?.[1]?.trim() ?? null,
          };
        },
      }),
    ),
  },
});
