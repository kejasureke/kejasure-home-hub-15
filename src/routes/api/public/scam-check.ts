import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/scam-check")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "scamCheck",
        // Exactly one of the two: a Kenyan mobile number as 2547XXXXXXXX or 2541XXXXXXXX, or a published listing.
        input: z.object({ phone: z.string().regex(/^254[17]\d{8}$/).optional(), listingId: z.uuid().optional() }),
        output: z.object({
          /** How many different people reported it; dismissed reports are not counted. */
          reports: z.number(),
          /** The most common reason given, as the report form's reason id. */
          topReason: z.string().nullable(),
          /** True when the team took a listing down. */
          removed: z.boolean(),
        }),
        handler: async ({ input, supabase }) => {
          if ((input.phone === undefined) === (input.listingId === undefined)) throw apiError(400, "Check one phone number or one listing.");
          // The database function answers with counts only: never who reported, their notes, or whether the number has an account.
          const { data, error } = await supabase.rpc("scam_check", input.listingId ? { _listing: input.listingId } : { _phone: input.phone ?? "" });
          if (error) throw error;
          const row = data[0];
          return { reports: row?.reports ?? 0, topReason: row?.top_reason ?? null, removed: row?.removed ?? false };
        },
      }),
    ),
  },
});
