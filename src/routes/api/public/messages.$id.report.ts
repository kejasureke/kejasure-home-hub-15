import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/messages/$id/report")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportMessage",
        input: z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(200) }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          // Row-level security and the reports trigger keep this to the caller and always open it for review.
          const { error } = await supabase
            .from("reports")
            .insert({ reporter_id: userId, target_type: "message", target_id: input.id, reason: input.reason });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
