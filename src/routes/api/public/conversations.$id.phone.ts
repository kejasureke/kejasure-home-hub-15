import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/conversations/$id/phone")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "revealConversationPhone",
        input: z.object({ id: z.uuid() }),
        // Null until a booking between the two is accepted; the database function enforces that.
        output: z.object({ phone: z.string().nullable() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("chat_contact_phone", { _conversation_id: input.id });
          if (error) throw error;
          return { phone: typeof data === "string" && data ? data : null };
        },
      }),
    ),
  },
});
