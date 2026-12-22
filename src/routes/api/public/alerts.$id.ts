import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/alerts/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteListingAlert",
        input: z.object({ id: z.uuid() }),
        output: z.object({ deleted: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("listing_alerts").delete().eq("id", input.id).eq("user_id", userId);
          if (error) throw error;
          return { deleted: true as const };
        },
      }),
    ),
  },
});
