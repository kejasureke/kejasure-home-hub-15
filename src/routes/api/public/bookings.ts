import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Booking, bookingRuleMessage, NewBooking, nightsBetween } from "@/lib/api-schemas/booking";
import { forwardToService, serviceMessage } from "@/lib/cloud-services/forward.server";

export const Route = createFileRoute("/api/public/bookings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyBookings",
        output: z.object({ bookings: z.array(Booking) }),
        handler: async ({ supabase, userId }) => {
          // Requests that waited past their limit close first, so the list never shows a stale "pending".
          await supabase.rpc("expire_stale_bookings").then(
            () => undefined,
            () => undefined,
          );
          const { data, error } = await supabase
            .from("bookings")
            .select(
              "id, type, status, listing_id, check_in, check_out, guests, total_kes, message, service_place, close_reason, created_at, listings(title, estate, county, listing_images(url, sort_order))",
            )
            .eq("guest_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(100);
          if (error) throw error;
          const covers = data.map((row) => [...(row.listings?.listing_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null);
          const paths = covers.filter((path): path is string => path !== null && !/^https?:\/\//.test(path));
          const signed = new Map<string, string>();
          if (paths.length > 0) {
            const { data: urls } = await supabase.storage.from("listing-media").createSignedUrls(paths, 60 * 60 * 6);
            for (const url of urls ?? []) if (url.path && url.signedUrl) signed.set(url.path, url.signedUrl);
          }
          return {
            bookings: data.map((row, index) => {
              const cover = covers[index] ?? null;
              return {
                id: row.id,
                type: String(row.type),
                status: String(row.status),
                listingId: row.listing_id,
                listingTitle: row.listings?.title ?? null,
                estate: row.listings?.estate ?? null,
                county: row.listings?.county ?? null,
                image: cover === null ? null : (signed.get(cover) ?? (/^https?:\/\//.test(cover) ? cover : null)),
                checkIn: row.check_in,
                checkOut: row.check_out,
                guests: row.guests,
                totalKes: row.total_kes === null ? null : Number(row.total_kes),
                time: /Preferred time: ([^\n]+)/.exec(row.message ?? "")?.[1]?.trim() ?? null,
                place: row.service_place ?? null,
                closeReason: row.close_reason,
                createdAt: new Date(row.created_at).toISOString(),
              };
            }),
          };
        },
      }),
      apiPost({
        name: "createBooking",
        input: NewBooking,
        output: z.object({ id: z.uuid(), status: z.string() }),
        handler: async ({ input, supabase, request }) => {
          const stay = input.type === "short_stay";
          if (stay && (!input.checkOut || nightsBetween(input.checkIn, input.checkOut) < 1)) throw apiError(400, "Pick a check-out date after check-in.");
          if (!stay && !input.time) throw apiError(400, "Pick a time for the viewing.");
          const { data: listing, error } = await supabase.from("listings").select("price_kes, segment").eq("id", input.listingId).maybeSingle();
          if (error) throw error;
          if (!listing) throw apiError(409, "This listing is no longer available.");
          const service = input.type === "service";
          if (service !== (listing.segment === "service")) throw apiError(400, service ? "This listing is a home, not a service." : "Services are requested from the provider's card.");
          if (service && !input.place) throw apiError(400, "Say where the job is.");
          // Stays are booked by the night and every other home is viewed; a request of the wrong kind is refused.
          if (!service && stay !== (listing.segment === "short_stay")) throw apiError(400, stay ? "This home takes viewing requests, not stay bookings." : "This stay is booked by the night.");
          // The estimate is worked out here from the listed price, never taken from the phone.
          const totalKes = stay && input.checkOut ? Number(listing.price_kes) * nightsBetween(input.checkIn, input.checkOut) : undefined;
          const { handleRequest } = await import("@/lib/cloud-services/booking-create.server");
          const { status, payload } = await forwardToService(handleRequest, request, {
            listingId: input.listingId,
            type: input.type,
            checkIn: input.checkIn,
            ...(stay
              ? { checkOut: input.checkOut, guests: input.guests ?? 1, totalKes }
              : { message: `Preferred time: ${input.time}`, ...(service ? { servicePlace: input.place } : {}) }),
          });
          const created = payload["data"] as { id?: unknown; status?: unknown } | undefined;
          if (status === 200 && typeof created?.id === "string") return { id: created.id, status: String(created.status ?? "requested") };
          // A booking rule (taken home, booked dates, three pending viewings) answers 200 with its reason.
          if (status === 200) throw apiError(409, bookingRuleMessage(serviceMessage(payload, "Your request could not be sent.")));
          // The device check answers 403 in its own words; say what it means for the person instead.
          if (status === 403) throw apiError(403, "Requests can't be sent from this app yet. Please try again later.");
          throw apiError(status, serviceMessage(payload, "Your request could not be sent."));
        },
      }),
    ),
  },
});
