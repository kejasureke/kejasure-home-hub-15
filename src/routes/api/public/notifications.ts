import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Notice = z.object({
  id: z.uuid(),
  /** listing, booking, price, verified, or another kind a newer server sends. */
  type: z.string(),
  title: z.string(),
  body: z.string(),
  createdAt: z.string(),
  read: z.boolean(),
  deepLink: z.string().nullable(),
});

export const Route = createFileRoute("/api/public/notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: z.object({ notifications: z.array(Notice), unread: z.number() }),
        handler: async ({ supabase, userId }) => {
          const [list, unread] = await Promise.all([
            supabase
              .from("notifications")
              .select("id, type, title, body, created_at, read_at, deep_link")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(100),
            supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
          ]);
          if (list.error) throw list.error;
          return {
            notifications: list.data.map((row) => ({
              id: row.id,
              type: row.type,
              title: row.title,
              body: row.body ?? "",
              createdAt: new Date(row.created_at).toISOString(),
              read: row.read_at !== null,
              deepLink: row.deep_link,
            })),
            unread: unread.count ?? list.data.filter((row) => row.read_at === null).length,
          };
        },
      }),
      apiPost({
        name: "markAllNotificationsRead",
        output: z.object({ unread: z.literal(0) }),
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
          if (error) throw error;
          return { unread: 0 as const };
        },
      }),
    ),
  },
});
