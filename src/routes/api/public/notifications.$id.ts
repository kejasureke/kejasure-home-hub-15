import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/notifications/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "markNotificationRead",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid(), read: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("id", input.id)
            .eq("user_id", userId)
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Notification not found");
          return { id: data.id, read: true as const };
        },
      }),
      apiDelete({
        name: "deleteNotification",
        input: z.object({ id: z.uuid() }),
        output: z.object({ deleted: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("notifications").delete().eq("id", input.id).eq("user_id", userId);
          if (error) throw error;
          return { deleted: true as const };
        },
      }),
    ),
  },
});
