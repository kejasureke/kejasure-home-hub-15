import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/conversations/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getConversationAccess",
        input: z.object({ id: z.uuid() }),
        // Chat opens only once the provider has accepted a booking request; the database decides.
        output: z.object({ accepted: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("can_chat_in_conversation", { _conversation_id: input.id });
          if (error) throw error;
          return { accepted: data === true };
        },
      }),
    ),
  },
});
