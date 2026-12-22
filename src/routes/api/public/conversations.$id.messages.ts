import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { forwardToService, serviceMessage } from "@/lib/cloud-services/forward.server";

const Message = z.object({
  id: z.uuid(),
  body: z.string(),
  mine: z.boolean(),
  createdAt: z.string(),
  /** Screened as a request for money; the phone shows a caution under it. */
  flagged: z.boolean(),
  /** Removed by moderation; the body is withheld. */
  hidden: z.boolean(),
  /** The other person has opened it. */
  read: z.boolean(),
});

export const Route = createFileRoute("/api/public/conversations/$id/messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessages",
        input: z.object({ id: z.uuid() }),
        output: z.object({ messages: z.array(Message) }),
        handler: async ({ input, supabase, userId }) => {
          // Newest 200, shown oldest first; row-level security limits this to the caller's own chats.
          const { data, error } = await supabase
            .from("messages")
            .select("id, body, sender_id, created_at, flagged, hidden_at, read_at")
            .eq("conversation_id", input.id)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(200);
          if (error) throw error;
          return {
            messages: (data ?? [])
              .reverse()
              .map((row) => ({
                id: row.id,
                body: row.hidden_at ? "" : (row.body ?? ""),
                mine: row.sender_id === userId,
                createdAt: row.created_at,
                flagged: Boolean(row.flagged),
                hidden: row.hidden_at !== null,
                read: row.read_at !== null,
              })),
          };
        },
      }),
      apiPost({
        name: "sendMessage",
        input: z.object({ id: z.uuid(), body: z.string().trim().min(1).max(2000) }),
        output: Message,
        handler: async ({ input, request }) => {
          const { handleRequest } = await import("@/lib/cloud-services/chat-send.server");
          const { status, payload } = await forwardToService(handleRequest, request, {
            conversationId: input.id,
            body: input.body,
          });
          const row = payload["data"] as { id?: unknown; body?: unknown; created_at?: unknown; flagged?: unknown } | undefined;
          if (status !== 200 || typeof row?.id !== "string" || typeof row.created_at !== "string") {
            throw apiError(status === 200 ? 500 : status, serviceMessage(payload, "Message not sent"));
          }
          return { id: row.id, body: typeof row.body === "string" ? row.body : input.body, mine: true, createdAt: row.created_at, flagged: row.flagged === true, hidden: false, read: false };
        },
      }),
    ),
  },
});
