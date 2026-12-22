import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/conversations/$id/read")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "markConversationRead",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("messages")
            .update({ read_at: new Date().toISOString() })
            .eq("conversation_id", input.id)
            .neq("sender_id", userId)
            .is("read_at", null);
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
