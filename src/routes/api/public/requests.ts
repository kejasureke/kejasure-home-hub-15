import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const IncomingRequest = z.object({
  id: z.uuid(),
  listingId: z.uuid(),
  listingTitle: z.string(),
  /** rental, short_stay, commercial, corporate or service. */
  listingSegment: z.string(),
  listingStatus: z.string(),
  /** viewing, short_stay or service. */
  type: z.string(),
  /** requested, accepted, declined, cancelled or completed. */
  status: z.string(),
  checkIn: z.string().nullable(),
  checkOut: z.string().nullable(),
  guests: z.number().nullable(),
  slotAt: z.string().nullable(),
  servicePlace: z.string().nullable(),
  closeReason: z.string().nullable(),
  createdAt: z.string(),
  /** First name only: a provider never sees the tenant's full profile before accepting. */
  guestName: z.string(),
});

export const Route = createFileRoute("/api/public/requests")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listIncomingRequests",
        output: z.object({ requests: z.array(IncomingRequest) }),
        handler: async ({ supabase }) => {
          await supabase.rpc("expire_stale_bookings").then(
            () => undefined,
            () => undefined,
          );
          const { data, error } = await supabase.rpc("my_incoming_requests");
          if (error) throw error;
          return {
            requests: (data ?? []).map((r) => ({
              id: r.id,
              listingId: r.listing_id,
              listingTitle: r.listing_title ?? "Listing",
              listingSegment: String(r.listing_segment),
              listingStatus: String(r.listing_status),
              type: String(r.type),
              status: String(r.status),
              checkIn: r.check_in ?? null,
              checkOut: r.check_out ?? null,
              guests: r.guests ?? null,
              slotAt: r.slot_at ?? null,
              servicePlace: r.service_place ?? null,
              closeReason: r.close_reason ?? null,
              createdAt: new Date(r.created_at).toISOString(),
              guestName: r.guest_name ?? "Tenant",
            })),
          };
        },
      }),
    ),
  },
});
