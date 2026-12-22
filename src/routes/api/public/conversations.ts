import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const Conversation = z.object({
  id: z.uuid(),
  otherName: z.string(),
  otherVerified: z.boolean(),
  otherRole: z.string(),
  listingTitle: z.string().nullable(),
  lastBody: z.string().nullable(),
  lastAt: z.string().nullable(),
  unread: z.number(),
});

export const Route = createFileRoute("/api/public/conversations")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversations",
        output: z.object({ conversations: z.array(Conversation) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.rpc("my_conversations");
          if (error) throw error;
          return {
            conversations: (data ?? []).map((row) => ({
              id: row.id,
              otherName: row.other_name ?? "KejaSure user",
              otherVerified: Boolean(row.other_verified),
              otherRole: row.other_role ?? "tenant",
              listingTitle: row.listing_title ?? null,
              lastBody: row.last_body ?? null,
              lastAt: row.last_at ?? null,
              unread: row.unread ?? 0,
            })),
          };
        },
      }),
    ),
  },
});
